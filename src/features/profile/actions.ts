"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/queries";
import { type ActionResult, invalid } from "@/lib/action-result";
import { db } from "@/server/db";
import { type ProfileInput, profileSchema } from "./schema";

export async function saveProfile(input: ProfileInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  await db.profile.update({
    where: { id: user.id },
    data: { ...parsed.data, onboardedAt: new Date() },
  });
  revalidatePath("/app", "layout");
  return { success: true };
}

export async function skipOnboarding(): Promise<void> {
  const user = await requireUser();
  await db.profile.update({
    where: { id: user.id },
    data: { onboardedAt: new Date() },
  });
  redirect("/app/dashboard");
}
