import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://qvgfwggqxkpbwtyvaupa.supabase.co").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_Anon_key ||
    process.env.Anon_key ||
    "placeholder-anon-key"
  ).trim();

  return createServerClient(
    url,
    anonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // called from a Server Component; middleware handles refresh
          }
        },
      },
    }
  );
}

export function createAdminClient() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://qvgfwggqxkpbwtyvaupa.supabase.co").trim();
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.Service_role ||
    process.env.SUPABASE_SERVICE_ROLE ||
    ""
  ).trim();

  if (!serviceRoleKey) return null;

  const { createClient: createSupabaseClient } = require("@supabase/supabase-js");
  return createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

