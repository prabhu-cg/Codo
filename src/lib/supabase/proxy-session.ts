import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/env/client";
import { safeNextPath } from "@/lib/safe-next";

/**
 * Refreshes the session cookie (Server Components cannot) and redirects early.
 * A convenience, not the authorisation boundary: pages, queries and actions
 * each verify the user themselves.
 */
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const env = getSupabaseEnv();

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname, search, searchParams } = request.nextUrl;

  if (!user && (pathname === "/app" || pathname.startsWith("/app/"))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  if (user && (pathname === "/login" || pathname === "/signup")) {
    const next = safeNextPath(searchParams.get("next"), "/app/dashboard");
    return NextResponse.redirect(new URL(next, request.url));
  }

  return response;
}
