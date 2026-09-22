/**
 * Demo Mode lets the app run entirely on in-memory seed data, with auth
 * bypassed, so it can be explored without a configured Supabase project.
 * It turns off automatically the moment real Supabase credentials are set.
 */
export const DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder");
