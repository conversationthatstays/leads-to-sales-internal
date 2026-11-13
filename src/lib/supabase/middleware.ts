import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";


const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password", "/auth"];

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));


  let supabaseResponse = NextResponse.next({ request });

  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://qvgfwggqxkpbwtyvaupa.supabase.co").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_Anon_key ||
    process.env.Anon_key ||
    "placeholder-anon-key"
  ).trim();

  const supabase = createServerClient(
    url,
    anonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  const hasAuthCookie = request.cookies.getAll().some(
    (c) => c.name.includes("-auth-token") && c.value && c.value.length > 20
  );

  // Root path handling
  if (path === "/") {
    const url = request.nextUrl.clone();
    url.pathname = hasAuthCookie ? "/dashboard" : "/login";
    return NextResponse.redirect(url);
  }

  // Fast-path: Unauthenticated user attempting to access protected route without any auth token
  if (!hasAuthCookie && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", path);
    return NextResponse.redirect(url);
  }

  // If user has auth token or route is public, return immediately.
  // Protected Server Components (getCurrentProfile) will verify user token.
  return supabaseResponse;
}

