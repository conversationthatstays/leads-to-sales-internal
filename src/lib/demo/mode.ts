/**
 * Demo Mode lets the app run entirely on in-memory seed data, with auth
 * bypassed, so it can be explored without a configured Supabase project.
 * It turns off automatically when real Supabase credentials are set,
 * but can also be triggered via NEXT_PUBLIC_DEMO_MODE=true or demo cookies.
 */
const rawDemo = (process.env.NEXT_PUBLIC_DEMO_MODE ?? "").trim().toLowerCase();
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();

export const DEMO_MODE =
  rawDemo === "true" ||
  (rawDemo !== "false" && (!url || url.includes("placeholder") || url.includes("your-project")));

export const DEMO_COOKIE_NAME = "pipeline_demo_mode";
export const DEMO_USER_COOKIE_NAME = "pipeline_demo_user_id";

export async function isDemoSession(): Promise<boolean> {
  if (DEMO_MODE) return true;
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    return cookieStore.get(DEMO_COOKIE_NAME)?.value === "true";
  } catch {
    return false;
  }
}

