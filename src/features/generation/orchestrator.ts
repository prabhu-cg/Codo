import "server-only";
import type { AIProvider, AIResult } from "@/server/ai/types";
import { AIError } from "@/server/ai/types";
import { logger } from "@/server/logger";
import { resolveStack, type Stack } from "./adapters/registry";
import type { GeneratedFile, Selection } from "./adapters/types";
import { GenerationError } from "./errors";
import { REFINE_PROMPT, SYSTEM_PROMPT } from "./instructions";
import { normaliseSpec, tidyChanges, tidyDraft } from "./normalise";
import { packageFiles } from "./package-files";
import { applyChanges, refinementSchema } from "./patch";
import { repairDraft, strandedStates } from "./repair";
import { parsePrompt } from "./prompt";
import type { Stage } from "./stages";
import {
  type ComponentSpec,
  type DraftSpec,
  interpretationJsonSchema,
  interpretationSchema,
  providerSchema,
  SPEC_VERSION,
} from "./spec";
import { validateSpec } from "./validate-spec";

export type GenerationOutput = {
  spec: ComponentSpec;
  files: GeneratedFile[];
  requirements: string[];
  model: string;
  usage: AIResult["usage"];
};

/** Per attempt; two attempts must fit the route's 120-second limit. */
const TIMEOUT_MS = 55_000;

type Parsed =
  { draft: DraftSpec; requirements: string[] } | { problems: string[] };

/** Specification -> validation -> adapter -> build check. No AI involved. */
export async function compileSpec(
  given: DraftSpec,
  selection: Selection,
): Promise<{ spec: ComponentSpec; files: GeneratedFile[] }> {
  const draft = repairDraft(given);
  const stack = resolveStack(selection);
  if (!stack) throw new GenerationError("unsupported_stack");
  if (validateSpec(draft).length) throw new GenerationError("invalid_spec");
  return build(draft, selection, stack);
}

async function build(
  draft: DraftSpec,
  selection: Selection,
  stack: Stack,
  onStage: (stage: Stage) => void = () => {},
) {
  onStage("generate");
  const spec: ComponentSpec = {
    ...draft,
    specVersion: SPEC_VERSION,
    dependencies: Object.entries(stack.peerDependencies).map(
      ([name, version]) => ({
        name,
        version,
        kind: name === "tailwindcss" ? "build" : "runtime",
      }),
    ),
  };
  const source = stack.framework.generate(spec, {
    css: stack.css,
    library: stack.library,
  });
  onStage("build");
  const files = await packageFiles(spec, source, selection, stack);
  return { spec, files };
}

/** Asks the AI, checks the reply, allows one repair, then compiles. */
async function run({
  request,
  system,
  schema,
  maxOutputTokens,
  read,
  selection,
  stack,
  provider,
  onStage,
}: {
  request: string;
  system: string;
  schema: Record<string, unknown>;
  maxOutputTokens?: number;
  read: (data: unknown) => Parsed;
  selection: Selection;
  stack: Stack;
  provider: Pick<AIProvider, "id" | "generateStructured">;
  onStage: (stage: Stage) => void;
}): Promise<GenerationOutput> {
  const usage = { inputTokens: 0, outputTokens: 0 };
  let user = request;
  let problems: string[] = [];

  for (let attempt = 0; attempt < 2; attempt++) {
    onStage(attempt === 0 ? "interpret" : "repair");
    let result: AIResult;
    try {
      result = await provider.generateStructured({
        system,
        user,
        schema,
        schemaName: "component",
        maxOutputTokens,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof AIError) {
        // Keep the real reason if only the repair was throttled.
        if (attempt > 0 && error.code === "rate_limited") break;
        throw error;
      }
      throw new GenerationError("provider_error");
    }
    usage.inputTokens += result.usage.inputTokens;
    usage.outputTokens += result.usage.outputTokens;

    onStage("validate");
    const parsed = read(result.data);
    if ("draft" in parsed) {
      const normalised = normaliseSpec(parsed.draft);
      problems = [
        ...validateSpec(normalised),
        ...strandedStates(normalised).map(
          (name) =>
            `State "${name}" is never changed. Read a variant or a prop instead.`,
        ),
      ].slice(0, 10);
      if (!problems.length) {
        const built = await build(normalised, selection, stack, onStage);
        return {
          ...built,
          requirements: parsed.requirements,
          model: result.model,
          usage,
        };
      }
    } else {
      problems = parsed.problems;
    }
    // Why a reply was rejected, for tuning the instructions.
    logger.warn("generation.rejected_reply", { attempt, problems });
    user = `${request}\n\nYour previous reply was rejected. Fix these and return the whole result again:\n- ${problems.join("\n- ")}`;
  }
  throw new GenerationError("invalid_spec");
}

const issues = (error: {
  issues: { path: PropertyKey[]; message: string }[];
}) =>
  error.issues
    .slice(0, 6)
    .map((i) => `${i.path.map(String).join(".")}: ${i.message}`);

type Options = {
  selection: Selection;
  provider: Pick<AIProvider, "id" | "generateStructured">;
  onStage?: (stage: Stage) => void;
};

/** Prompt -> interpretation -> specification -> validation -> adapter -> build check. */
export async function generateComponent({
  prompt,
  selection,
  provider,
  onStage = () => {},
}: Options & { prompt: string }): Promise<GenerationOutput> {
  const request = parsePrompt(prompt);
  // Checked before spending anything on AI.
  const stack = resolveStack(selection);
  if (!stack) throw new GenerationError("unsupported_stack");

  return run({
    request,
    system: SYSTEM_PROMPT,
    schema: interpretationJsonSchema(),
    selection,
    stack,
    provider,
    onStage,
    read: (data) => {
      const parsed = interpretationSchema.safeParse(tidyDraft(data));
      if (!parsed.success) return { problems: issues(parsed.error) };
      const { outcome, reason, spec: draft, requirements } = parsed.data;
      if (outcome !== "ok") throw new GenerationError(outcome, reason);
      return draft
        ? { draft, requirements }
        : { problems: ["spec is required when outcome is ok"] };
    },
  });
}

/** The specification without the empty values, to keep the prompt small. */
const compact = (spec: DraftSpec) =>
  JSON.stringify(spec, (key, value) =>
    key === "specVersion" ||
    key === "dependencies" ||
    value === null ||
    (Array.isArray(value) && !value.length)
      ? // The root's null parent is meaningful.
        key === "parent"
        ? null
        : undefined
      : value,
  );

/** Current specification + change -> new specification, then the same checks. */
export async function refineComponent({
  instruction,
  spec,
  requirements,
  selection,
  provider,
  onStage = () => {},
}: Options & {
  instruction: string;
  spec: ComponentSpec;
  requirements: string[];
}): Promise<GenerationOutput> {
  const change = parsePrompt(instruction);
  const stack = resolveStack(selection);
  if (!stack) throw new GenerationError("unsupported_stack");
  const base: DraftSpec = draftOf(spec);
  const approved = requirements.map((r) => `- ${r}`).join("\n") || "- None";

  const output = await run({
    request: `Current specification:\n${compact(base)}\n\nApproved requirements:\n${approved}\n\nChange: ${change}`,
    system: REFINE_PROMPT,
    schema: providerSchema(refinementSchema),
    // The reply holds only changes, so less is reserved than for a new one.
    maxOutputTokens: 3000,
    selection,
    stack,
    provider,
    onStage,
    read: (data) => {
      const parsed = refinementSchema.safeParse(tidyChanges(data));
      if (!parsed.success) return { problems: issues(parsed.error) };
      const { outcome, reason, changes, requirements: added } = parsed.data;
      if (outcome !== "ok") throw new GenerationError(outcome, reason);
      return changes
        ? { draft: applyChanges(base, changes), requirements: added }
        : { problems: ["changes is required when outcome is ok"] };
    },
  });
  return {
    ...output,
    // Approved requirements are kept by the application, not left to the AI.
    requirements: [...new Set([...requirements, ...output.requirements])].slice(
      0,
      30,
    ),
  };
}

export function draftOf(spec: ComponentSpec): DraftSpec {
  const draft: Partial<ComponentSpec> = { ...spec };
  delete draft.specVersion;
  delete draft.dependencies;
  return draft as DraftSpec;
}
