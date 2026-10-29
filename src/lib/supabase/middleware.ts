import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_MODE, DEMO_COOKIE_NAME, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";

const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password", "/auth"];

export async function updateSession(request: NextRequest) {
  const isDemo = DEMO_MODE || request.cookies.get(DEMO_COOKIE_NAME)?.value === "true";
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));

  if (isDemo) {
    const demoUserId = request.cookies.get(DEMO_USER_COOKIE_NAME)?.value;
    const isAuthenticated = Boolean(demoUserId);

    // Root path redirect
    if (path === "/") {
      const url = request.nextUrl.clone();
      url.pathname = isAuthenticated ? "/dashboard" : "/login";
      return NextResponse.redirect(url);
    }

    // Visiting login or signup while already authenticated -> go to dashboard
    if ((path === "/login" || path === "/signup") && isAuthenticated) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }

    // Unauthenticated user trying to access protected route -> redirect to /login
    if (!isAuthenticated && !isPublic) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("redirect", path);
      return NextResponse.redirect(url);
    }

    return NextResponse.next({ request });
  }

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

  let user = null;
  try {
    const authResult = await supabase.auth.getUser();
    user = authResult.data.user;
  } catch {
    user = null;
  }

  // Root path handling
  if (path === "/") {
    const url = request.nextUrl.clone();
    url.pathname = user ? "/dashboard" : "/login";
    return NextResponse.redirect(url);
  }

  // Unauthenticated user attempting to access protected route
  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", path);
    return NextResponse.redirect(url);
  }

  // Authenticated user attempting to access login or signup
  if (user && (path === "/login" || path === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

