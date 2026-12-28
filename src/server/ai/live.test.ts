// @vitest-environment node
import { describe, expect, it } from "vitest";
import { generateComponent } from "@/features/generation/orchestrator";
import { PROVIDER_IDS, PROVIDERS } from "@/lib/ai-catalog";
import { createProvider } from "./index";

/* Real calls that spend real tokens: run with `pnpm test:live` only. */
const only = process.env.LIVE_MODELS?.split(",");

describe.each(PROVIDER_IDS)("%s, live", (id) => {
  const key = process.env[`${id.toUpperCase()}_API_KEY`];
  const models = PROVIDERS[id].models
    .map((m) => m.id)
    .filter((m) => !only || only.includes(m));

  it.skipIf(!process.env.LIVE_AI || !key).each(models)(
    "%s accepts the key and builds a component",
    async (model) => {
      const provider = createProvider(id, key!, model);
      await provider.checkAccess(AbortSignal.timeout(10_000));
      const output = await generateComponent({
        // One of the examples offered on the New component page.
        prompt:
          "A row of three dismissible status alerts: success, warning and error.",
        selection: {
          framework: "react",
          language: "ts",
          css: "tailwind",
          library: "none",
        },
        provider,
      });
      expect(output.files[0].content).toContain("export");
      expect(output.usage.outputTokens).toBeGreaterThan(0);
    },
    130_000,
  );
});
