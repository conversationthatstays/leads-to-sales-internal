import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { redirect } from "next/navigation";

export const getCurrentProfile = cache(async (): Promise<{ userId: string; email: string; profile: Profile | null }> => {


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
    const metaRole = user.user_metadata?.role as any;
    const determinedRole = metaRole ? metaRole : (user.email?.toLowerCase().includes("admin") ? "admin" : "sales_executive");
    userProfile = {
      id: user.id,
      full_name: (user.user_metadata?.full_name as string) ?? user.email?.split("@")[0] ?? "User",
      email: user.email ?? "",
      phone: (user.user_metadata?.phone as string) ?? null,
      avatar_url: null,
      role: determinedRole,
      manager_id: null,
      is_active: true,
      created_at: user.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  return { userId: user.id, email: user.email ?? "", profile: userProfile };
});
