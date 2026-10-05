import { createClient } from "@/lib/supabase/server";
import { DEMO_MODE } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export interface DashboardKpis {
  totalLeads: number;
  newLeadsToday: number;
  qualifiedLeads: number;
  activeOpportunities: number;
  pipelineValue: number;
  wonRevenue: number;
  conversionRate: number;
  overdueFollowUps: number;
  followUpsToday: number;
}

export interface FunnelStageData {
  key: string;
  label: string;
  color: string;
  count: number;
  value: number;
}

export async function getDashboardKpis(): Promise<DashboardKpis> {
  if (DEMO_MODE) {
    const leads = demo.allLeadsHydrated();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const openLeads = leads.filter((l) => l.status === "open");
    const wonLeads = leads.filter((l) => l.status === "won");
    const pipelineValue = openLeads.reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0);
    const wonRevenue = demo.sales.reduce((sum, s) => sum + s.amount, 0);
    const now = Date.now();
    const overdue = demo.followUps.filter((f) => f.status === "scheduled" && new Date(f.scheduled_at).getTime() < now);
    const today = demo.followUps.filter(
      (f) => f.status === "scheduled" && new Date(f.scheduled_at) >= startOfDay && new Date(f.scheduled_at).getTime() < startOfDay.getTime() + 86400000
    );
    return {
      totalLeads: leads.length,
      newLeadsToday: leads.filter((l) => new Date(l.created_at) >= startOfDay).length,
      qualifiedLeads: openLeads.filter((l) => l.lead_score >= 50).length,
      activeOpportunities: demo.opportunities.filter((o) => o.status === "open").length,
      pipelineValue,
      wonRevenue,
      conversionRate: leads.length > 0 ? Math.round((wonLeads.length / leads.length) * 1000) / 10 : 0,
      overdueFollowUps: overdue.length,
      followUpsToday: today.length,
    };
  }

  const supabase = await createClient();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    totalLeadsRes,
    newLeadsRes,
    qualifiedRes,
    oppsRes,
    pipelineRes,
    wonRes,
    wonLeadsCountRes,
    overdueRes,
    todayFollowUpsRes,
  ] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("is_archived", false),
    supabase.from("leads").select("id", { count: "exact", head: true }).gte("created_at", startOfDay.toISOString()),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "open").gte("lead_score", 50),
    supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("leads").select("estimated_deal_value").eq("status", "open"),
    supabase.from("sales").select("amount"),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "won"),
    supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("status", "scheduled").lt("scheduled_at", new Date().toISOString()),
    supabase
      .from("follow_ups")
      .select("id", { count: "exact", head: true })
      .eq("status", "scheduled")
      .gte("scheduled_at", startOfDay.toISOString())
      .lt("scheduled_at", new Date(startOfDay.getTime() + 86400000).toISOString()),
  ]);

  const pipelineValue = (pipelineRes.data ?? []).reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0);
  const wonRevenue = (wonRes.data ?? []).reduce((sum, s) => sum + (s.amount ?? 0), 0);
  const totalLeads = totalLeadsRes.count ?? 0;
  const wonCount = wonLeadsCountRes.count ?? 0;
  const conversionRate = totalLeads > 0 ? Math.round((wonCount / totalLeads) * 1000) / 10 : 0;

  return {
    totalLeads,
    newLeadsToday: newLeadsRes.count ?? 0,
    qualifiedLeads: qualifiedRes.count ?? 0,
    activeOpportunities: oppsRes.count ?? 0,
    pipelineValue,
    wonRevenue,
    conversionRate,
    overdueFollowUps: overdueRes.count ?? 0,
    followUpsToday: todayFollowUpsRes.count ?? 0,
  };
}

const FUNNEL_KEYS = ["new", "contacted", "qualified", "meeting", "proposal", "negotiation", "won"];

export async function getFunnelData(): Promise<FunnelStageData[]> {
  if (DEMO_MODE) {
    const stages = demo.pipelineStages.filter((s) => FUNNEL_KEYS.includes(s.key)).sort((a, b) => a.position - b.position);
    const leads = demo.allLeadsHydrated();
    return stages.map((s) => {
      const stageLeads = leads.filter((l) => l.stage_id === s.id);
      return {
        key: s.key,
        label: s.label,
        color: s.color,
        count: stageLeads.length,
        value: stageLeads.reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0),
      };
    });
  }

  const supabase = await createClient();
  const { data: stages } = await supabase.from("pipeline_stages").select("*").in("key", FUNNEL_KEYS).order("position");
  const { data: leads } = await supabase.from("leads").select("stage_id, estimated_deal_value").eq("is_archived", false);

  return (stages ?? []).map((s) => {
    const stageLeads = (leads ?? []).filter((l) => l.stage_id === s.id);
    return {
      key: s.key,
      label: s.label,
      color: s.color,
      count: stageLeads.length,
      value: stageLeads.reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0),
    };
  });
}

export async function getRevenueTrend(): Promise<{ month: string; revenue: number }[]> {
  if (DEMO_MODE) {
    const months: { month: string; revenue: number }[] = [];
    const base = new Date();
    base.setDate(1);
    for (let i = 5; i >= 0; i--) {
      const d = new Date(base);
      d.setMonth(d.getMonth() - i);
      const isCurrentMonth = i === 0;
      months.push({
        month: d.toLocaleDateString("en-IN", { month: "short" }),
        revenue: isCurrentMonth ? demo.sales.reduce((sum, s) => sum + s.amount, 0) : Math.round(600000 + Math.random() * 900000),
      });
    }
    return months;
  }

  const supabase = await createClient();
  const since = new Date();
  since.setMonth(since.getMonth() - 5);
  since.setDate(1);
  const { data } = await supabase.from("sales").select("amount, closed_at").gte("closed_at", since.toISOString().slice(0, 10));

  const buckets = new Map<string, number>();
  for (let i = 0; i < 6; i++) {
    const d = new Date(since);
    d.setMonth(d.getMonth() + i);
    buckets.set(d.toLocaleDateString("en-IN", { month: "short" }), 0);
  }
  for (const row of data ?? []) {
    const d = new Date(row.closed_at);
    const key = d.toLocaleDateString("en-IN", { month: "short" });
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + row.amount);
  }
  return Array.from(buckets.entries()).map(([month, revenue]) => ({ month, revenue }));
}

export interface RecentActivityItem {
  id: string;
  type: string;
  summary: string;
  created_at: string;
  lead_id: string;
  actor_name: string | null;
}

export async function getRecentActivity(limit = 8): Promise<RecentActivityItem[]> {
  if (DEMO_MODE) {
    return demo.leadActivities.slice(0, limit).map((a) => {
      const actor = demo.profiles.find((p) => p.id === a.created_by);
      return {
        id: a.id,
        type: a.type,
        summary: a.summary,
        created_at: a.created_at,
        lead_id: a.lead_id,
        actor_name: actor?.full_name ?? null,
      };
    });
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("lead_activities")
    .select("id, type, summary, created_at, lead_id, actor:profiles!lead_activities_created_by_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((d) => {
    const actor = d.actor as unknown as { full_name: string } | { full_name: string }[] | null;
    const actorName = Array.isArray(actor) ? actor[0]?.full_name : actor?.full_name;
    return {
      id: d.id,
      type: d.type,
      summary: d.summary,
      created_at: d.created_at,
      lead_id: d.lead_id,
      actor_name: actorName ?? null,
    };
  });
}

