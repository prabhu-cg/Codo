import { z } from "zod";

export const PRIMARY_USE = {
  DESIGN: "Design",
  DEVELOPMENT: "Development",
  BOTH: "Both",
} as const;
export const EXPERIENCE = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
} as const;
export const AI_MODE = {
  MANAGED: "Codo-managed AI",
  BYOK: "My own API key",
} as const;

/** Every answer but the name is optional; "" means "not answered". */
const optional = <T extends string>(values: Record<T, string>) =>
  z
    .enum(Object.keys(values) as [T, ...T[]])
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : (v as T)));

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a display name")
    .max(60, "Name must be at most 60 characters"),
  primaryUse: optional(PRIMARY_USE),
  experience: optional(EXPERIENCE),
  aiMode: optional(AI_MODE),
});

export type ProfileInput = z.input<typeof profileSchema>;
