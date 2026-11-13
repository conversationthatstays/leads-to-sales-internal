import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import type { Profile } from "@/types/database";
import { getPipelineStages } from "@/lib/data/reference";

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

export const getDashboardKpis = cache(async (profile?: Profile | null): Promise<DashboardKpis> => {
  if (await isDemoSession()) {
    let leads = demo.allLeadsHydrated();
    let sales = demo.sales;
    let opportunities = demo.opportunities;
    let followUps = demo.followUps;

    if (profile?.role === "sales_executive") {
      leads = leads.filter((l) => l.assigned_to === profile.id || l.created_by === profile.id);
      sales = sales.filter((s) => s.salesperson_id === profile.id);
      opportunities = opportunities.filter((o) => o.salesperson_id === profile.id);
      followUps = followUps.filter((f) => f.owner_id === profile.id || f.created_by === profile.id);
    } else if (profile?.role === "sales_manager") {
      const teamIds = demo.profiles.filter((p) => p.manager_id === profile.id || p.id === profile.id).map((p) => p.id);
      leads = leads.filter((l) => (l.assigned_to && teamIds.includes(l.assigned_to)) || l.created_by === profile.id);
      sales = sales.filter((s) => s.salesperson_id && teamIds.includes(s.salesperson_id));
      opportunities = opportunities.filter((o) => o.salesperson_id && teamIds.includes(o.salesperson_id));
      followUps = followUps.filter((f) => (f.owner_id && teamIds.includes(f.owner_id)) || f.created_by === profile.id);
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const openLeads = leads.filter((l) => l.status === "open");
    const wonLeads = leads.filter((l) => l.status === "won");
    const pipelineValue = openLeads.reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0);
    const wonRevenue = sales.reduce((sum, s) => sum + s.amount, 0);
    const now = Date.now();
    const overdue = followUps.filter((f) => f.status === "scheduled" && new Date(f.scheduled_at).getTime() < now);
    const today = followUps.filter(
      (f) => f.status === "scheduled" && new Date(f.scheduled_at) >= startOfDay && new Date(f.scheduled_at).getTime() < startOfDay.getTime() + 86400000
    );
    return {
      totalLeads: leads.length,
      newLeadsToday: leads.filter((l) => new Date(l.created_at) >= startOfDay).length,
      qualifiedLeads: openLeads.filter((l) => l.lead_score >= 50).length,
      activeOpportunities: opportunities.filter((o) => o.status === "open").length,
      pipelineValue,
      wonRevenue,
      conversionRate: leads.length > 0 ? Math.round((wonLeads.length / leads.length) * 1000) / 10 : 0,
      overdueFollowUps: overdue.length,
      followUpsToday: today.length,
    };
  }

  try {
    const supabase = await createClient();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // In Supabase mode, PostgreSQL RLS policies enforce role-scoping on authenticated calls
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
      supabase.from("opportunities").select("id", { count: "exact", head: true }),
      supabase.from("leads").select("estimated_deal_value").eq("status", "open"),
      supabase.from("sales_records").select("final_deal_value"),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "won"),
      supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("is_completed", false).lt("scheduled_at", new Date().toISOString()),
      supabase
        .from("follow_ups")
        .select("id", { count: "exact", head: true })
        .eq("is_completed", false)
        .gte("scheduled_at", startOfDay.toISOString())
        .lt("scheduled_at", new Date(startOfDay.getTime() + 86400000).toISOString()),
    ]);

    const pipelineValue = (pipelineRes.data ?? []).reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0);
    const wonRevenue = (wonRes.data ?? []).reduce((sum, s) => sum + (Number(s.final_deal_value) || 0), 0);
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
  } catch (err) {
    console.error("Error in getDashboardKpis:", err);
    return {
      totalLeads: 0,
      newLeadsToday: 0,
      qualifiedLeads: 0,
      activeOpportunities: 0,
      pipelineValue: 0,
      wonRevenue: 0,
      conversionRate: 0,
      overdueFollowUps: 0,
      followUpsToday: 0,
    };
  }
});

const FUNNEL_KEYS = ["new", "contacted", "qualified", "meeting", "proposal", "negotiation", "won"];

export const getFunnelData = cache(async (profile?: Profile | null): Promise<FunnelStageData[]> => {
  if (await isDemoSession()) {
    const allStages = await getPipelineStages();
    const stages = allStages.filter((s) => FUNNEL_KEYS.includes(s.key));
    let leads = demo.allLeadsHydrated();
    if (profile?.role === "sales_executive") {
      leads = leads.filter((l) => l.assigned_to === profile.id || l.created_by === profile.id);
    } else if (profile?.role === "sales_manager") {
      const teamIds = demo.profiles.filter((p) => p.manager_id === profile.id || p.id === profile.id).map((p) => p.id);
      leads = leads.filter((l) => (l.assigned_to && teamIds.includes(l.assigned_to)) || l.created_by === profile.id);
    }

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

  try {
    const [allStages, supabase] = await Promise.all([
      getPipelineStages(),
      createClient(),
    ]);

    const stages = allStages.filter((s) => FUNNEL_KEYS.includes(s.key));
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
  } catch (err) {
    console.error("Error in getFunnelData:", err);
    return [];
  }
});

export const getRevenueTrend = cache(async (profile?: Profile | null): Promise<{ month: string; revenue: number }[]> => {
  const base = new Date();
  base.setDate(1);
  const buckets = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(base);
    d.setMonth(d.getMonth() - i);
    buckets.set(d.toLocaleDateString("en-IN", { month: "short" }), 0);
  }

  if (await isDemoSession()) {
    let salesList = demo.sales;
    if (profile?.role === "sales_executive") {
      salesList = salesList.filter((s) => s.salesperson_id === profile.id);
    } else if (profile?.role === "sales_manager") {
      const teamIds = demo.profiles.filter((p) => p.manager_id === profile.id || p.id === profile.id).map((p) => p.id);
      salesList = salesList.filter((s) => s.salesperson_id && teamIds.includes(s.salesperson_id));
    }
    for (const row of salesList) {
      const d = new Date(row.closed_at);
      const key = d.toLocaleDateString("en-IN", { month: "short" });
      if (buckets.has(key)) {
        buckets.set(key, (buckets.get(key) ?? 0) + row.amount);
      }
    }
    return Array.from(buckets.entries()).map(([month, revenue]) => ({ month, revenue }));
  }

  try {
    const supabase = await createClient();
    const since = new Date(base);
    since.setMonth(since.getMonth() - 5);
    const { data } = await supabase
      .from("sales_records")
      .select("final_deal_value, closed_at")
      .gte("closed_at", since.toISOString().slice(0, 10));

    for (const row of data ?? []) {
      const d = new Date(row.closed_at);
      const key = d.toLocaleDateString("en-IN", { month: "short" });
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + (Number(row.final_deal_value) || 0));
    }
    return Array.from(buckets.entries()).map(([month, revenue]) => ({ month, revenue }));
  } catch (err) {
    console.error("Error in getRevenueTrend:", err);
    return Array.from(buckets.entries()).map(([month, revenue]) => ({ month, revenue }));
  }
});

export interface RecentActivityItem {
  id: string;
  type: string;
  summary: string;
  created_at: string;
  lead_id: string;
  actor_name: string | null;
}

export const getRecentActivity = cache(async (limit = 8, profile?: Profile | null): Promise<RecentActivityItem[]> => {
  if (await isDemoSession()) {
    let activities = demo.leadActivities;
    if (profile?.role === "sales_executive") {
      const myLeadIds = new Set(demo.leads.filter((l) => l.assigned_to === profile.id || l.created_by === profile.id).map((l) => l.id));
      activities = activities.filter((a) => myLeadIds.has(a.lead_id));
    } else if (profile?.role === "sales_manager") {
      const teamIds = demo.profiles.filter((p) => p.manager_id === profile.id || p.id === profile.id).map((p) => p.id);
      const teamLeadIds = new Set(demo.leads.filter((l) => (l.assigned_to && teamIds.includes(l.assigned_to)) || l.created_by === profile.id).map((l) => l.id));
      activities = activities.filter((a) => teamLeadIds.has(a.lead_id));
    }
    return activities.slice(0, limit).map((a) => {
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

  try {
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
  } catch (err) {
    console.error("Error in getRecentActivity:", err);
    return [];
  }
});
