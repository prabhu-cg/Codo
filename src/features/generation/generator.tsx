"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { STAGES, type Stage } from "./stages";
import { MAX_PROMPT } from "./prompt";
import type { GenerateEvent, GenerateRequest } from "./request";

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
  const [language, setLanguage] = useState<"ts" | "js">("ts");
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
      framework: "react",
      language,
      css: "tailwind",
      library: "none",
      projectId: projectId || null,
      requestId: crypto.randomUUID(),
    };
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const reader = response
        .body!.pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        buffer += value ?? "";
        const lines = buffer.split("\n");
        buffer = done ? "" : lines.pop()!;
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line) as GenerateEvent;
          if (event.type === "stage") setStage(event.stage as Stage);
          if (event.type === "error") throw new Error(event.message);
          if (event.type === "done") {
            router.push(`/app/components/${event.id}`);
            router.refresh();
            return;
          }
        }
        if (done) throw new Error("");
      }
    } catch (failure) {
      setError(
        failure instanceof Error &&
          failure.message &&
          !(failure instanceof TypeError) &&
          !(failure instanceof SyntaxError)
          ? failure.message
          : "The connection was lost. Check Components before trying again.",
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
      <p className="text-muted-foreground text-sm">
        Stack: React · {language === "ts" ? "TypeScript" : "JavaScript"} ·
        Tailwind CSS · no component library
      </p>
      <details className="border-t pt-3">
        <summary className="cursor-pointer text-sm font-semibold">
          Advanced settings
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <FormField label="Language" htmlFor="language">
            <select
              id="language"
              className={select}
              value={language}
              onChange={(e) => setLanguage(e.target.value as "ts" | "js")}
            >
              <option value="ts">TypeScript</option>
              <option value="js">JavaScript</option>
            </select>
          </FormField>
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
          <FormField label="CSS framework" htmlFor="css">
            <select id="css" className={select}>
              <option>Tailwind CSS</option>
              <option disabled>Bootstrap (not yet)</option>
            </select>
          </FormField>
          <FormField label="Component library" htmlFor="library">
            <select id="library" className={select}>
              <option>None</option>
              <option disabled>Material UI (not yet)</option>
              <option disabled>Chakra UI (not yet)</option>
            </select>
          </FormField>
        </div>
      </details>
      <Button type="submit" disabled={busy || !prompt.trim()}>
        {busy ? "Generating…" : "Generate"}
      </Button>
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
