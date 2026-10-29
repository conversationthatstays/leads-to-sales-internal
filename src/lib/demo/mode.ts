/**
 * Demo Mode lets the app run entirely on in-memory seed data, with auth
 * bypassed, so it can be explored without a configured Supabase project.
 * It turns off automatically when real Supabase credentials are set,
 * but can also be triggered via NEXT_PUBLIC_DEMO_MODE=true or demo cookies.
 */
export const DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE !== "false" &&
  (process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project"));

export const DEMO_COOKIE_NAME = "pipeline_demo_mode";
export const DEMO_USER_COOKIE_NAME = "pipeline_demo_user_id";

