"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import { Drawer } from "@/components/drawer";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import {
  createProject,
  deleteProject,
  duplicateProject,
  renameProject,
  setProjectArchived,
} from "./actions";

/** A drawer with one field: used to create and to rename. */
function NameDrawer({
  open,
  onClose,
  title,
  initial = "",
  submitLabel,
  save,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  initial?: string;
  submitLabel: string;
  save: (name: string) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} title={title}>
      <form
        className="space-y-4"
        action={(data) =>
          start(async () => {
            const result = await save(String(data.get("name") ?? ""));
            if (!result.success) return setError(result.error);
            setError(null);
            onClose();
          })
        }
      >
        <FormField
          label="Project name"
          htmlFor="project-name"
          error={error ?? undefined}
        >
          <Input
            id="project-name"
            name="name"
            defaultValue={initial}
            maxLength={80}
            required
          />
        </FormField>
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </form>
    </Drawer>
  );
}

export function NewProjectButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" />
        New project
      </Button>
      <NameDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="New project"
        submitLabel="Create project"
        save={createProject}
      />
    </>
  );
}

export function ProjectMenu({
  id,
  name,
  archived,
  onDetailPage = false,
}: {
  id: string;
  name: string;
  archived: boolean;
  onDetailPage?: boolean;
}) {
  const router = useRouter();
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, start] = useTransition();

  function run(
    action: () => Promise<ActionResult>,
    message: string,
    after?: () => void,
  ) {
    start(async () => {
      const result = await action();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(message);
      after?.();
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" />}
          aria-label={`Actions for ${name}`}
          disabled={pending}
        >
          <MoreHorizontal aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {onDetailPage ? null : (
            <DropdownMenuItem
              onClick={() => router.push(`/app/projects/${id}`)}
            >
              Open
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => setRenaming(true)}>
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              run(() => duplicateProject(id), "Project duplicated")
            }
          >
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              run(
                () => setProjectArchived(id, !archived),
                archived ? "Project restored" : "Project archived",
              )
            }
          >
            {archived ? "Restore" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDeleting(true)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NameDrawer
        open={renaming}
        onClose={() => setRenaming(false)}
        title="Rename project"
        initial={name}
        submitLabel="Save name"
        save={(next) => renameProject(id, next)}
      />
      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent>
          <DialogTitle>Delete project?</DialogTitle>
          <DialogDescription>
            &ldquo;{name}&rdquo; will be permanently deleted. This can&rsquo;t
            be undone.
          </DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                run(
                  () => deleteProject(id),
                  "Project deleted",
                  () => {
                    setDeleting(false);
                    if (onDetailPage) router.push("/app/projects");
                  },
                )
              }
            >
              Delete project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
