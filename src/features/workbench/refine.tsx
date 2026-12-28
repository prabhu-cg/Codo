"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { failureMessage, readEvents } from "@/features/generation/events";
import { MAX_PROMPT } from "@/features/generation/prompt";
import type { RefineRequest } from "@/features/generation/request";
import { STAGES, type Stage } from "@/features/generation/stages";

const IDEAS = [
  "Make the buttons more compact",
  "Add a loading state",
  "Improve keyboard accessibility",
  "Add a trailing icon to the main button",
  "Make the component responsive",
  "Add a secondary variant",
];

export function Refine({
  componentId,
  requirements,
  handEdited,
  versionNumber,
  disabled,
  cost,
  beforeStart,
  onDone,
}: {
  componentId: string;
  requirements: string[];
  handEdited: boolean;
  versionNumber: number;
  disabled: boolean;
  cost: string;
  beforeStart: () => Promise<void>;
  onDone: (version: number | undefined) => Promise<void>;
}) {
  const [instruction, setInstruction] = useState("");
  const [dropped, setDropped] = useState<string[]>([]);
  const [stage, setStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const keep = requirements.filter((r) => !dropped.includes(r));

  async function refine() {
    setError(null);
    setStage("interpret");
    const body: RefineRequest = {
      componentId,
      instruction,
      keep,
      requestId: crypto.randomUUID(),
    };
    try {
      await beforeStart();
      const response = await fetch("/api/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const done = await readEvents(response, setStage);
      setInstruction("");
      await onDone(done.version);
    } catch (failure) {
      setError(
        failureMessage(
          failure,
          "The connection was lost. Check History before trying again.",
        ),
      );
    }
    setStage(null);
  }

  return (
    <form
      className="bg-card rounded-card space-y-3 border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void refine();
      }}
    >
      <h2 className="font-sans text-sm">Refine</h2>
      <div className="space-y-1">
        <label htmlFor="refine" className="text-xs font-semibold">
          What should change?
        </label>
        <Textarea
          id="refine"
          rows={3}
          required
          maxLength={MAX_PROMPT}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {IDEAS.map((idea) => (
          <Button
            key={idea}
            type="button"
            size="xs"
            variant="outline"
            onClick={() => setInstruction(idea)}
          >
            {idea}
          </Button>
        ))}
      </div>
      {keep.length ? (
        <details>
          <summary className="cursor-pointer text-xs font-semibold">
            Requirements being kept ({keep.length})
          </summary>
          <ul className="mt-2 space-y-1">
            {keep.map((r) => (
              <li key={r} className="flex items-start gap-1 text-xs">
                <span className="text-muted-foreground flex-1">{r}</span>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Stop keeping: ${r}`}
                  onClick={() => setDropped((d) => [...d, r])}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {handEdited ? (
        <p className="text-muted-foreground text-xs">
          Refinement starts from the specification, so hand edits to the code
          are not carried into the new version. They stay in your history, and
          nothing changes until you choose to use it.
        </p>
      ) : null}
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={disabled || stage !== null || !instruction.trim()}
      >
        {stage ? "Refining…" : "Refine"}
      </Button>
      <p className="text-muted-foreground text-xs" aria-live="polite">
        {stage
          ? STAGES[stage as Stage]
          : `${cost} Creates a new version to compare with version ${versionNumber}.`}
      </p>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
    </form>
  );
}
