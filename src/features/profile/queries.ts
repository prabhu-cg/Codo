import "server-only";
import { cache } from "react";
import { requireUser } from "@/features/auth/queries";
import { db } from "@/server/db";

export const getProfile = cache(async () => {
  const user = await requireUser();
  // The database trigger creates the row; upsert covers users who predate it.
  const profile = await db.profile.upsert({
    where: { id: user.id },
    update: {},
    create: {
      id: user.id,
      displayName: user.email?.split("@")[0].slice(0, 60) || "New user",
    },
  });
  return { ...profile, email: user.email ?? "" };
});
