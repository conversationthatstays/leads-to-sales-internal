import { createClient } from "@/lib/supabase/server";
import type { FollowUp } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

function hydrateFollowUp(f: FollowUp): FollowUp {
  const lead = demo.leads.find((l) => l.id === f.lead_id);
  const owner = demo.profiles.find((p) => p.id === f.owner_id);
  return {
    ...f,
    lead: (lead as unknown as FollowUp["lead"]) ?? null,
    owner: (owner as unknown as FollowUp["owner"]) ?? null,
  };
}

function mapDbFollowUp(f: any): FollowUp {
  return {
    ...f,
    owner: f.assigned_to_profile ?? f.owner ?? null,
    owner_id: f.assigned_to ?? f.owner_id ?? null,
    method: f.channel ?? f.method ?? "call",
    status: f.is_completed ? "completed" : "scheduled",
    priority: f.lead?.priority ?? "medium",
  };
}

export async function getOverdueFollowUps(limit = 6): Promise<FollowUp[]> {
  if (await isDemoSession()) {
    const now = new Date().toISOString();
    return demo.followUps
      .filter((f) => f.status === "scheduled" && f.scheduled_at < now)
      .map(hydrateFollowUp)
      .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
      .slice(0, limit);
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("follow_ups")
      .select("*, lead:leads(id, customer_name, company_name, priority), assigned_to_profile:profiles!follow_ups_assigned_to_fkey(id, full_name)")
      .eq("is_completed", false)
      .lt("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(limit);

    return (data ?? []).map(mapDbFollowUp);
  } catch (err) {
    console.error("Error in getOverdueFollowUps:", err);
    return [];
  }
}

export async function getFollowUpsByView(view: "today" | "upcoming" | "overdue" | "completed", userId?: string, isManager?: boolean) {
  if (await isDemoSession()) {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay.getTime() + 86400000);

    let list = demo.followUps.map(hydrateFollowUp);
    if (!isManager && userId) {
      list = list.filter((f) => f.owner_id === userId);
    }

    if (view === "today") {
      list = list.filter(
        (f) => f.status === "scheduled" && f.scheduled_at >= startOfDay.toISOString() && f.scheduled_at < endOfDay.toISOString()
      );
    } else if (view === "upcoming") {
      list = list.filter((f) => f.status === "scheduled" && f.scheduled_at >= endOfDay.toISOString());
    } else if (view === "overdue") {
      list = list.filter((f) => f.status === "scheduled" && f.scheduled_at < now.toISOString());
    } else {
      list = list.filter((f) => f.status === "completed");
    }

    return list.sort((a, b) =>
      view !== "completed" ? a.scheduled_at.localeCompare(b.scheduled_at) : (b.completed_at ?? "").localeCompare(a.completed_at ?? "")
    );
  }

  try {
    const supabase = await createClient();
    let query = supabase
      .from("follow_ups")
      .select("*, lead:leads(id, customer_name, company_name, priority, phone), assigned_to_profile:profiles!follow_ups_assigned_to_fkey(id, full_name)");

    if (!isManager && userId) query = query.eq("assigned_to", userId);

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay.getTime() + 86400000);

    if (view === "today") {
      query = query.eq("is_completed", false).gte("scheduled_at", startOfDay.toISOString()).lt("scheduled_at", endOfDay.toISOString());
    } else if (view === "upcoming") {
      query = query.eq("is_completed", false).gte("scheduled_at", endOfDay.toISOString());
    } else if (view === "overdue") {
      query = query.eq("is_completed", false).lt("scheduled_at", now.toISOString());
    } else {
      query = query.eq("is_completed", true);
    }

    const { data } = await query.order("scheduled_at", { ascending: view !== "completed" });
    return (data ?? []).map(mapDbFollowUp);
  } catch (err) {
    console.error("Error in getFollowUpsByView:", err);
    return [];
  }
}

