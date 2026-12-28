import "server-only";
import type { AIProvider, AIResult } from "@/server/ai/types";
import { AIError } from "@/server/ai/types";
import { resolveStack } from "./adapters/registry";
import type { GeneratedFile, Selection } from "./adapters/types";
import { GenerationError } from "./errors";
import { SYSTEM_PROMPT } from "./instructions";
import { normaliseSpec, tidyDraft } from "./normalise";
import { packageFiles } from "./package-files";
import { parsePrompt } from "./prompt";
import type { Stage } from "./stages";
import {
  type ComponentSpec,
  interpretationJsonSchema,
  interpretationSchema,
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

const TIMEOUT_MS = 45_000;

/** Prompt -> interpretation -> specification -> validation -> adapter -> build check. */
export async function generateComponent({
  prompt,
  selection,
  provider,
  onStage = () => {},
}: {
  prompt: string;
  selection: Selection;
  provider: AIProvider;
  onStage?: (stage: Stage) => void;
}): Promise<GenerationOutput> {
  const request = parsePrompt(prompt);
  // Checked before spending anything on AI.
  const stack = resolveStack(selection);
  if (!stack) throw new GenerationError("unsupported_stack");

  const schema = interpretationJsonSchema();
  const usage = { inputTokens: 0, outputTokens: 0 };
  let user = request;
  let problems: string[] = [];

  for (let attempt = 0; attempt < 2; attempt++) {
    onStage(attempt === 0 ? "interpret" : "repair");
    let result: AIResult;
    try {
      result = await provider.generateStructured({
        system: SYSTEM_PROMPT,
        user,
        schema,
        schemaName: "component",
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
    const parsed = interpretationSchema.safeParse(tidyDraft(result.data));
    if (!parsed.success) {
      problems = parsed.error.issues
        .slice(0, 6)
        .map((i) => `${i.path.join(".")}: ${i.message}`);
    } else {
      const { outcome, reason, spec: draft, requirements } = parsed.data;
      if (outcome !== "ok") throw new GenerationError(outcome, reason);
      if (!draft) {
        problems = ["spec is required when outcome is ok"];
      } else {
        const normalised = normaliseSpec(draft);
        problems = validateSpec(normalised).slice(0, 10);
        if (!problems.length) {
          onStage("generate");
          const spec: ComponentSpec = {
            ...normalised,
            specVersion: SPEC_VERSION,
            dependencies: [
              ...stack.framework.dependencies,
              ...stack.css.dependencies,
              ...stack.library.dependencies,
            ],
          };
          const source = stack.framework.generate(spec, {
            language: selection.language,
            css: stack.css,
          });
          onStage("build");
          const files = await packageFiles(spec, source, {
            language: selection.language,
            css: stack.css,
            library: stack.library,
          });
          return { spec, files, requirements, model: result.model, usage };
        }
      }
    }
    user = `${request}\n\nYour previous specification was rejected. Fix these and return the whole result again:\n- ${problems.join("\n- ")}`;
  }
  throw new GenerationError("invalid_spec");
}
