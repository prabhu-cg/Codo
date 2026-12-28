import { z } from "zod";

export const projectName = z
  .string()
  .trim()
  .min(1, "Enter a project name")
  .max(80, "Name must be at most 80 characters");

export const projectId = z.uuid();

export const PROJECT_SORTS = {
  updated: "Recently updated",
  created: "Recently created",
  name: "Name",
} as const;
export type ProjectSort = keyof typeof PROJECT_SORTS;

/** Search params are user input: anything unexpected falls back. */
export const projectListSchema = z.object({
  q: z.string().trim().max(80).catch(""),
  sort: z.enum(["updated", "created", "name"]).catch("updated"),
  view: z.enum(["active", "archived"]).catch("active"),
});

export function copyName(name: string): string {
  const suffix = " (copy)";
  return name.slice(0, 80 - suffix.length) + suffix;
}
