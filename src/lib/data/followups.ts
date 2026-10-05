import { createClient } from "@/lib/supabase/server";
import type { FollowUp } from "@/types/database";
import { DEMO_MODE } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

function hydrateFollowUp(f: FollowUp): FollowUp {
  const lead = demo.leads.find((l) => l.id === f.lead_id);
  const owner = demo.profiles.find((p) => p.id === f.owner_id);
  return {
    ...f,
    lead: lead
      ? {
          id: lead.id,
          customer_name: lead.customer_name,
          company_name: lead.company_name,
          priority: lead.priority,
          phone: lead.phone,
        }
      : null,
    owner: owner
      ? {
          id: owner.id,
          full_name: owner.full_name,
        }
      : null,
  };
}

export async function getOverdueFollowUps(limit = 6): Promise<FollowUp[]> {
  if (DEMO_MODE) {
    const now = new Date().toISOString();
    return demo.followUps
      .filter((f) => f.status === "scheduled" && f.scheduled_at < now)
      .map(hydrateFollowUp)
      .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
      .slice(0, limit);
  }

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
  if (DEMO_MODE) {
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

