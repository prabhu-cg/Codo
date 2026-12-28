"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { evaluate, type Selection } from "@/features/compatibility/registry";
import { StackPicker } from "@/features/compatibility/stack-picker";
import { STAGES, type Stage } from "./stages";
import { MAX_PROMPT } from "./prompt";
import { failureMessage, readEvents } from "./events";
import type { GenerateRequest } from "./request";

const EXAMPLES = [
  "Create a responsive pricing card with three tiers, a highlighted recommended plan, monthly and annual billing and accessible interactions.",
  "A sign-up form with name and email fields, a terms checkbox and a primary submit button.",
  "A row of three dismissible status alerts: success, warning and error.",
];

const select = "border-input bg-card h-10 w-full rounded-lg border text-sm";
const ORDER: Stage[] = ["interpret", "validate", "generate", "build"];

export function Generator({
  initialPrompt,
  projects,
  initialProjectId,
}: {
  initialPrompt: string;
  projects: { id: string; name: string }[];
  initialProjectId: string;
}) {
  const router = useRouter();
  const [prompt, setPrompt] = useState(initialPrompt);
  const [stack, setStack] = useState<Selection>({
    framework: "react",
    language: "ts",
    css: "tailwind",
    library: "none",
  });
  const supported = evaluate(stack).status !== "incompatible";
  const [projectId, setProjectId] = useState(initialProjectId);
  const [stage, setStage] = useState<Stage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setError(null);
    setStage("interpret");
    const body: GenerateRequest = {
      prompt,
      ...stack,
      projectId: projectId || null,
      requestId: crypto.randomUUID(),
    };
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const { id } = await readEvents(response, (s) => setStage(s as Stage));
      router.push(`/app/components/${id}`);
      router.refresh();
    } catch (failure) {
      setError(
        failureMessage(
          failure,
          "The connection was lost. Check Components before trying again.",
        ),
      );
      setBusy(false);
      setStage(null);
    }
  }

  const current = stage === "repair" ? 1 : ORDER.indexOf(stage as Stage);

  return (
    <form
      className="bg-card rounded-card space-y-4 border p-5"
      onSubmit={(event) => {
        event.preventDefault();
        void generate();
      }}
    >
      <FormField
        label="Describe your component"
        htmlFor="prompt"
        hint="One component, not a page or an app."
      >
        <Textarea
          id="prompt"
          rows={5}
          maxLength={MAX_PROMPT}
          required
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
        />
      </FormField>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground text-xs">Examples:</span>
        {["Pricing", "Sign-up form", "Alerts"].map((label, i) => (
          <Button
            key={label}
            type="button"
            size="xs"
            variant="outline"
            onClick={() => setPrompt(EXAMPLES[i])}
          >
            {label}
          </Button>
        ))}
      </div>
      <StackPicker value={stack} onChange={setStack} />
      <FormField label="Save to project" htmlFor="project">
        <select
          id="project"
          className={select}
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
        >
          <option value="">No project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </FormField>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy || !supported || !prompt.trim()}>
          {busy ? "Generating…" : "Generate"}
        </Button>
        {supported ? null : (
          <p className="text-muted-foreground text-sm">
            Choose a compatible stack to generate.
          </p>
        )}
      </div>
      {busy ? (
        <ol aria-live="polite" className="space-y-1.5 text-sm">
          {ORDER.map((key, i) => (
            <li
              key={key}
              className={
                i > current ? "text-muted-foreground" : "text-foreground"
              }
            >
              <span className="mr-2 inline-flex size-4 items-center justify-center align-middle">
                {i < current ? (
                  <Check className="size-4" aria-label="Done" />
                ) : null}
                {i === current ? (
                  <Loader2
                    className="size-4 animate-spin"
                    aria-label="In progress"
                  />
                ) : null}
              </span>
              {STAGES[i === current && stage === "repair" ? "repair" : key]}
            </li>
          ))}
        </ol>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="bg-destructive-soft text-destructive rounded-lg px-3 py-2 text-sm"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
