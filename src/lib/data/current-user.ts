import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { redirect } from "next/navigation";
import { DEMO_MODE } from "@/lib/demo/mode";
import { DEMO_USER_ID, profiles as demoProfiles } from "@/lib/demo/store";

export async function getCurrentProfile(): Promise<{ userId: string; email: string; profile: Profile | null }> {
  if (DEMO_MODE) {
    const profile = demoProfiles.find((p) => p.id === DEMO_USER_ID)!;
    return { userId: DEMO_USER_ID, email: profile.email, profile };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  return { userId: user.id, email: user.email ?? "", profile: profile as Profile | null };
}
