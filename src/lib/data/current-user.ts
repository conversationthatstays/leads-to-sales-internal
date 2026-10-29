import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { DEMO_MODE, DEMO_COOKIE_NAME, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import { DEMO_USER_ID, profiles as demoProfiles } from "@/lib/demo/store";

export async function getCurrentProfile(): Promise<{ userId: string; email: string; profile: Profile | null }> {
  const cookieStore = await cookies();
  const isDemo = DEMO_MODE || cookieStore.get(DEMO_COOKIE_NAME)?.value === "true";

  if (isDemo) {
    const activeUserId = cookieStore.get(DEMO_USER_COOKIE_NAME)?.value;
    if (!activeUserId) {
      redirect("/login");
    }
    const profile = demoProfiles.find((p) => p.id === activeUserId) || demoProfiles[0];
    return { userId: profile.id, email: profile.email, profile };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  let userProfile: Profile | null = (profile as Profile | null);
  if (!userProfile) {
    userProfile = {
      id: user.id,
      full_name: (user.user_metadata?.full_name as string) ?? user.email?.split("@")[0] ?? "User",
      email: user.email ?? "",
      phone: (user.user_metadata?.phone as string) ?? null,
      avatar_url: null,
      role: (user.user_metadata?.role as any) ?? "admin",
      manager_id: null,
      is_active: true,
      created_at: user.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  return { userId: user.id, email: user.email ?? "", profile: userProfile };
}
