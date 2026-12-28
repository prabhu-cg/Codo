import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { resolveStack } from "../src/features/generation/adapters/registry";
import { normaliseSpec } from "../src/features/generation/normalise";
import { element, pricingDraft } from "../src/test/fixtures/pricing-spec";

export const admin = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

/** A finished generation, as the engine would leave it, without calling AI. */
export async function seedGeneration(
  userId: string,
  stackChoice = { css: "tailwind", library: "none" },
): Promise<string> {
  const draft = pricingDraft();
  draft.props.push({
    name: "loading",
    type: "boolean",
    description: "Shows a spinner",
    defaultJson: "false",
    itemFields: [],
  });
  draft.elements.push(
    element({
      id: "spin",
      parent: draft.elements[0].id,
      tag: "p",
      text: "Loading plans",
      showIf: { source: "props.loading", op: "truthy", value: "" },
    }),
  );
  // An ordinary on/off setting, unlike "loading", which the state bar controls.
  draft.props.push({
    name: "showNote",
    type: "boolean",
    description: "Shows a note",
    defaultJson: "false",
    itemFields: [],
  });
  draft.elements.push(
    element({
      id: "note",
      parent: draft.elements[0].id,
      tag: "p",
      text: "Prices exclude tax",
      showIf: { source: "props.showNote", op: "truthy", value: "" },
    }),
  );
  const spec = {
    ...normaliseSpec(draft),
    specVersion: "1.0" as const,
    dependencies: [],
  };
  const selection = {
    framework: "react",
    language: "ts" as const,
    ...stackChoice,
  };
  const stack = resolveStack(selection)!;
  const [file] = stack.framework.generate(spec, stack);
  const id = randomUUID();
  const { error } = await admin()
    .from("generations")
    .insert({
      id,
      userId,
      requestId: randomUUID(),
      status: "SUCCEEDED",
      prompt: "A pricing table with three tiers",
      language: "ts",
      name: spec.name,
      spec,
      files: [
        { path: file.path, content: file.content },
        { path: "README.md", content: "# Readme" },
      ],
    });
  if (error) throw error;
  if (stackChoice.css === "tailwind" && stackChoice.library === "none")
    return id;
  // Generations don't record a stack, so other stacks need the component too.
  const now = new Date().toISOString();
  const rows = [
    await admin()
      .from("components")
      .insert({
        id,
        userId,
        prompt: "A pricing table with three tiers",
        language: "ts",
        name: spec.name,
        updatedAt: now,
        ...stackChoice,
      }),
    await admin().from("component_versions").insert({
      id: randomUUID(),
      componentId: id,
      number: 1,
      source: "GENERATED",
      label: "Generated",
      spec,
      code: file.content,
      readme: "# Readme",
      values: {},
      requirements: [],
      handEdited: false,
      baseNumber: 1,
    }),
    await admin().from("generations").update({ componentId: id }).eq("id", id),
  ];
  for (const row of rows) if (row.error) throw row.error;
  return id;
}
