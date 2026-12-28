"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2, Plus } from "lucide-react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { evaluate, type Selection } from "@/features/compatibility/registry";
import { StackPicker } from "@/features/compatibility/stack-picker";
import { createProject } from "@/features/projects/actions";
import { ProjectFields } from "@/features/projects/project-fields";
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
const STEPS = ["Project", "Describe", "Technology"];

export function Generator({
  initialPrompt,
  projects,
  initialProjectId,
  onBusy,
}: {
  initialPrompt: string;
  projects: { id: string; name: string }[];
  initialProjectId: string;
  onBusy: (busy: boolean) => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [stack, setStack] = useState<Selection>({
    framework: "react",
    language: "ts",
    css: "tailwind",
    library: "none",
  });
  const supported = evaluate(stack).status !== "incompatible";
  const [chosen, setProjectId] = useState(initialProjectId);
  // The most recently used project, until another is picked.
  const projectId = chosen || projects[0]?.id || "";
  const [stage, setStage] = useState<Stage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, startCreating] = useTransition();
  const [adding, setAdding] = useState(false);
  const ready = [!!projectId, !!prompt.trim(), supported][step];

  function working(next: boolean) {
    setBusy(next);
    onBusy(next);
  }

  async function generate() {
    working(true);
    setError(null);
    setStage("interpret");
    const body: GenerateRequest = {
      prompt,
      ...stack,
      projectId,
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
      working(false);
      setStage(null);
    }
  }

  const current = stage === "repair" ? 1 : ORDER.indexOf(stage as Stage);

  // Also shown when a link opens the wizard before there is any project.
  if (adding || !projects.length) {
    return (
      <form
        className="space-y-4"
        action={(data) =>
          startCreating(async () => {
            const result = await createProject(
              String(data.get("name") ?? ""),
              String(data.get("description") ?? ""),
              String(data.get("color") ?? "amber"),
            );
            if (!result.success) return setError(result.error);
            setError(null);
            setProjectId(result.id ?? "");
            setAdding(false);
            setStep(1);
          })
        }
      >
        <p className="text-sm">
          {projects.length
            ? "The component will be saved to the new project."
            : "Components belong to a project. Create one to continue."}
        </p>
        <ProjectFields error={error ?? undefined} />
        <div className="flex gap-3">
          {projects.length ? (
            <Button
              type="button"
              variant="outline"
              disabled={creating}
              onClick={() => {
                setError(null);
                setAdding(false);
              }}
            >
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={creating}>
            Create project
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        if (step < STEPS.length - 1) setStep(step + 1);
        else void generate();
      }}
    >
      <ol aria-label="Steps" className="flex gap-2 text-xs font-semibold">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={
              i === step
                ? "border-primary text-foreground flex-1 border-b-2 pb-1.5"
                : "text-muted-foreground flex-1 border-b-2 pb-1.5"
            }
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <div className="space-y-2">
          <FormField
            label="Save to project"
            htmlFor="project"
            hint="Every component belongs to a project."
          >
            <select
              id="project"
              className={select}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(null);
              setAdding(true);
            }}
          >
            <Plus aria-hidden="true" />
            New project
          </Button>
        </div>
      ) : null}

      {step === 1 ? (
        <>
          <FormField
            label="Describe your component"
            htmlFor="prompt"
            hint="One component, not a page or an app."
          >
            <Textarea
              id="prompt"
              rows={6}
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
        </>
      ) : null}

      {step === 2 ? <StackPicker value={stack} onChange={setStack} /> : null}

      <div className="flex flex-wrap items-center gap-3">
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setStep(step - 1)}
          >
            Back
          </Button>
        ) : null}
        {/* Keyed, so a click on Next cannot land on Generate and submit. */}
        {step < STEPS.length - 1 ? (
          <Button key="next" type="submit" disabled={!ready}>
            Next
          </Button>
        ) : (
          <Button key="generate" type="submit" disabled={busy || !ready}>
            {busy ? "Generating…" : "Generate"}
          </Button>
        )}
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
