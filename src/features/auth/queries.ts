import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/server/supabase/server-client";

/**
 * Verified with Supabase's Auth server, never `getSession()`, because
 * authorisation depends on it. Memoised per request.
 */
export const getUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Call in every protected page, query and action; the proxy is not enough. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
