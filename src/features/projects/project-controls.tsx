"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EllipsisVertical, Plus } from "lucide-react";
import { toast } from "sonner";
import { Drawer } from "@/components/drawer";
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
import type { ActionResult } from "@/lib/action-result";
import {
  createProject,
  deleteProject,
  duplicateProject,
  setProjectArchived,
  updateProject,
} from "./actions";
import { ProjectFields } from "./project-fields";

/** Used to create a project and to edit one. */
function ProjectDrawer({
  open,
  onClose,
  title,
  name,
  description,
  color,
  submitLabel,
  save,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  name?: string;
  description?: string;
  color?: string;
  submitLabel: string;
  save: (
    name: string,
    description: string,
    color: string,
  ) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} title={title}>
      <form
        className="space-y-4"
        action={(data) =>
          start(async () => {
            const result = await save(
              String(data.get("name") ?? ""),
              String(data.get("description") ?? ""),
              String(data.get("color") ?? "amber"),
            );
            if (!result.success) return setError(result.error);
            setError(null);
            onClose();
          })
        }
      >
        <ProjectFields
          name={name}
          description={description}
          color={color}
          error={error ?? undefined}
        />
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </form>
    </Drawer>
  );
}

export function NewProjectButton({
  variant = "default",
}: {
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" />
        New project
      </Button>
      <ProjectDrawer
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
  description,
  color,
  archived,
  onDetailPage = false,
}: {
  id: string;
  name: string;
  description: string;
  color: string;
  archived: boolean;
  onDetailPage?: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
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
          <EllipsisVertical aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {onDetailPage ? null : (
            <DropdownMenuItem
              onClick={() => router.push(`/app/projects/${id}`)}
            >
              Open
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => setEditing(true)}>
            Edit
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
      <ProjectDrawer
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit project"
        name={name}
        description={description}
        color={color}
        submitLabel="Save project"
        save={(next, about, shade) => updateProject(id, next, about, shade)}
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
