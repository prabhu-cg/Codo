import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy-session";

export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Only the routes that read the session. Marketing pages stay static.
export const config = {
  matcher: ["/app/:path*", "/login", "/signup", "/reset-password"],
};
