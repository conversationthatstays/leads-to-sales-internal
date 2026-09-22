import { createClient } from "@/lib/supabase/server";
import type { FollowUp } from "@/types/database";

export async function getOverdueFollowUps(limit = 6): Promise<FollowUp[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follow_ups")
    .select("*, lead:leads(id, customer_name, company_name, priority), owner:profiles!follow_ups_owner_id_fkey(id, full_name)")
    .eq("status", "scheduled")
    .lt("scheduled_at", new Date().toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(limit);

  return (data as unknown as FollowUp[]) ?? [];
}

export async function getFollowUpsByView(view: "today" | "upcoming" | "overdue" | "completed", userId?: string, isManager?: boolean) {
  const supabase = await createClient();
  let query = supabase
    .from("follow_ups")
    .select("*, lead:leads(id, customer_name, company_name, priority, phone), owner:profiles!follow_ups_owner_id_fkey(id, full_name)");

  if (!isManager && userId) query = query.eq("owner_id", userId);

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay.getTime() + 86400000);

  if (view === "today") {
    query = query.eq("status", "scheduled").gte("scheduled_at", startOfDay.toISOString()).lt("scheduled_at", endOfDay.toISOString());
  } else if (view === "upcoming") {
    query = query.eq("status", "scheduled").gte("scheduled_at", endOfDay.toISOString());
  } else if (view === "overdue") {
    query = query.eq("status", "scheduled").lt("scheduled_at", now.toISOString());
  } else {
    query = query.eq("status", "completed");
  }

  const { data } = await query.order("scheduled_at", { ascending: view !== "completed" });
  return (data as unknown as FollowUp[]) ?? [];
}
