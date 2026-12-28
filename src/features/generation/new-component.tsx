"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Drawer } from "@/components/drawer";
import { Button } from "@/components/ui/button";
import { Generator } from "./generator";

export type NewComponentContext = {
  projects: { id: string; name: string }[];
  /** Which AI will be used, and what it costs the user. */
  note: string;
};

/** The "New component" button and the wizard it opens in a drawer. */
export function NewComponent({
  projects,
  note,
  projectId = "",
  initialPrompt = "",
  defaultOpen = false,
  variant = "default",
}: NewComponentContext & {
  projectId?: string;
  initialPrompt?: string;
  /** Opened by a link such as /app/new. */
  defaultOpen?: boolean;
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [busy, setBusy] = useState(false);

  function change(next: boolean) {
    // Closing would not stop a generation, only hide how it went.
    if (busy) return;
    setOpen(next);
    // So that reloading does not open the drawer again.
    if (!next && defaultOpen)
      window.history.replaceState(null, "", window.location.pathname);
  }

  return (
    <>
      <div className="flex flex-col items-center gap-1">
        <Button
          variant={variant}
          disabled={!projects.length}
          onClick={() => setOpen(true)}
        >
          <Plus aria-hidden="true" />
          New component
        </Button>
        {projects.length ? null : (
          <p className="text-muted-foreground text-xs">
            Create a project first.
          </p>
        )}
      </div>
      <Drawer
        open={open}
        onOpenChange={change}
        title="New component"
        description={note}
        size="lg"
      >
        <Generator
          projects={projects}
          initialProjectId={projectId}
          initialPrompt={initialPrompt}
          onBusy={setBusy}
        />
      </Drawer>
    </>
  );
}
