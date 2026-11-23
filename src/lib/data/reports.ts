import { createClient } from "@/lib/supabase/server";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { lostCategoryLabel } from "@/lib/constants";

export interface LeadsBySource { name: string; count: number }
export interface LeadsByStage { name: string; count: number; color: string }
export interface SalespersonPerformance {
  id: string;
  name: string;
  leadsAssigned: number;
  followUpsCompleted: number;
  opportunities: number;
  dealsWon: number;
  revenue: number;
  conversionRate: number;
  overdueFollowUps: number;
}

export async function getLeadsBySource(): Promise<LeadsBySource[]> {
  if (await isDemoSession()) {
    const leads = demo.leads.filter((l) => !l.is_archived);
    const sources = demo.leadSources;
    const counts = new Map<string, number>();
    for (const l of leads) {
      const key = l.lead_source_id ?? "unknown";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return sources
      .map((s) => ({ name: s.name, count: counts.get(s.id) ?? 0 }))
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count);
  }

  try {
    const supabase = await createClient();
    const { data: leads } = await supabase.from("leads").select("lead_source_id").eq("is_archived", false);
    const { data: sources } = await supabase.from("lead_sources").select("id, name");

    const counts = new Map<string, number>();
    for (const l of leads ?? []) {
      const key = l.lead_source_id ?? "unknown";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return (sources ?? [])
      .map((s) => ({ name: s.name, count: counts.get(s.id) ?? 0 }))
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count);
  } catch (err) {
    console.error("Error in getLeadsBySource:", err);
    return [];
  }
}

export async function getLeadsByStage(): Promise<LeadsByStage[]> {
  if (await isDemoSession()) {
    const leads = demo.leads.filter((l) => !l.is_archived);
    const stages = [...demo.pipelineStages].sort((a, b) => a.position - b.position);
    const counts = new Map<string, number>();
    for (const l of leads) {
      if (l.stage_id) counts.set(l.stage_id, (counts.get(l.stage_id) ?? 0) + 1);
    }
    return stages.map((s) => ({ name: s.label, count: counts.get(s.id) ?? 0, color: s.color }));
  }

  try {
    const supabase = await createClient();
    const { data: leads } = await supabase.from("leads").select("stage_id").eq("is_archived", false);
    const { data: stages } = await supabase.from("pipeline_stages").select("id, label, color, position").order("position");

    const counts = new Map<string, number>();
    for (const l of leads ?? []) {
      if (l.stage_id) counts.set(l.stage_id, (counts.get(l.stage_id) ?? 0) + 1);
    }
    return (stages ?? []).map((s) => ({ name: s.label, count: counts.get(s.id) ?? 0, color: s.color }));
  } catch (err) {
    console.error("Error in getLeadsByStage:", err);
    return [];
  }
}

export async function getWonVsLost(): Promise<{ name: string; value: number }[]> {
  if (await isDemoSession()) {
    const won = demo.leads.filter((l) => l.status === "won").length;
    const lost = demo.leads.filter((l) => l.status === "lost").length;
    return [
      { name: "Won", value: won },
      { name: "Lost", value: lost },
    ];
  }

  try {
    const supabase = await createClient();
    const [won, lost] = await Promise.all([
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "won"),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "lost"),
    ]);
    return [
      { name: "Won", value: won.count ?? 0 },
      { name: "Lost", value: lost.count ?? 0 },
    ];
  } catch (err) {
    console.error("Error in getWonVsLost:", err);
    return [{ name: "Won", value: 0 }, { name: "Lost", value: 0 }];
  }
}

export async function getLostReasons(): Promise<{ reason: string; count: number }[]> {
  if (await isDemoSession()) {
    const counts = new Map<string, number>();
    for (const l of demo.leads.filter((x) => x.status === "lost" && x.lost_reason)) {
      const r = l.lost_category ? lostCategoryLabel(l.lost_category) : (l.lost_reason ?? "Other");
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase.from("leads").select("lost_reason, lost_category").eq("status", "lost");
    const counts = new Map<string, number>();
    for (const l of data ?? []) {
      const reason = l.lost_category ? lostCategoryLabel(l.lost_category) : (l.lost_reason ?? "Uncategorised");
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);
  } catch (err) {
    console.error("Error in getLostReasons:", err);
    return [];
  }
}

export async function getSalesCycleAndDealSize(): Promise<{ avgDealSize: number; avgSalesCycleDays: number }> {
  if (await isDemoSession()) {
    const won = demo.leads.filter((l) => l.status === "won");
    if (won.length === 0) return { avgDealSize: 0, avgSalesCycleDays: 0 };
    const avgDealSize = won.reduce((sum, l) => sum + (l.actual_sales_value ?? l.estimated_deal_value ?? 0), 0) / won.length;
    const avgSalesCycleDays =
      won.reduce((sum, l) => sum + (new Date(l.updated_at).getTime() - new Date(l.created_at).getTime()) / 86400000, 0) / won.length;
    return { avgDealSize, avgSalesCycleDays: Math.max(1, Math.round(avgSalesCycleDays)) };
  }

  try {
    const supabase = await createClient();
    const { data: won } = await supabase.from("leads").select("actual_sales_value, created_at, updated_at").eq("status", "won");
    if (!won || won.length === 0) return { avgDealSize: 0, avgSalesCycleDays: 0 };

    const avgDealSize = won.reduce((sum, l) => sum + (l.actual_sales_value ?? 0), 0) / won.length;
    const avgSalesCycleDays =
      won.reduce((sum, l) => sum + (new Date(l.updated_at).getTime() - new Date(l.created_at).getTime()) / 86400000, 0) / won.length;

    return { avgDealSize, avgSalesCycleDays: Math.round(avgSalesCycleDays) };
  } catch (err) {
    console.error("Error in getSalesCycleAndDealSize:", err);
    return { avgDealSize: 0, avgSalesCycleDays: 0 };
  }
}

export async function getSalespersonPerformance(): Promise<SalespersonPerformance[]> {
  if (await isDemoSession()) {
    const executives = demo.profiles.filter((p) => p.role === "sales_executive" && p.is_active);
    const now = new Date().toISOString();
    return executives
      .map((p) => {
        const assignedLeads = demo.leads.filter((l) => l.assigned_to === p.id);
        const wonLeads = assignedLeads.filter((l) => l.status === "won");
        const opps = demo.opportunities.filter((o) => o.salesperson_id === p.id);
        const followUps = demo.followUps.filter((f) => f.owner_id === p.id);
        const revenue = demo.sales.filter((s) => s.salesperson_id === p.id).reduce((sum, s) => sum + s.amount, 0) ||
          wonLeads.reduce((sum, l) => sum + (l.actual_sales_value ?? l.estimated_deal_value ?? 0), 0);
        const overdue = followUps.filter((f) => f.status === "scheduled" && f.scheduled_at < now).length;
        const conversionRate = assignedLeads.length > 0 ? Math.round((wonLeads.length / assignedLeads.length) * 1000) / 10 : 0;

        return {
          id: p.id,
          name: p.full_name,
          leadsAssigned: assignedLeads.length,
          followUpsCompleted: followUps.filter((f) => f.status === "completed").length,
          opportunities: opps.length,
          dealsWon: wonLeads.length,
          revenue,
          conversionRate,
          overdueFollowUps: overdue,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }

  try {
    const supabase = await createClient();
    const { data: profiles } = await supabase.from("profiles").select("id, full_name").eq("role", "sales_executive").eq("is_active", true);

    const results: SalespersonPerformance[] = [];

    for (const p of profiles ?? []) {
      const [leadsRes, followUpsRes, oppsRes, wonRes, totalRes, salesRes, overdueRes] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("assigned_to", p.id),
        supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("assigned_to", p.id).eq("is_completed", true),
        supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("assigned_to", p.id),
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("assigned_to", p.id).eq("status", "won"),
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("assigned_to", p.id),
        supabase.from("sales_records").select("final_deal_value").eq("closed_by", p.id),
        supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("assigned_to", p.id).eq("is_completed", false).lt("scheduled_at", new Date().toISOString()),
      ]);

      const leadsAssigned = leadsRes.count ?? 0;
      const dealsWon = wonRes.count ?? 0;
      const revenue = (salesRes.data ?? []).reduce((sum, s) => sum + (Number(s.final_deal_value) || 0), 0);

      results.push({
        id: p.id,
        name: p.full_name,
        leadsAssigned,
        followUpsCompleted: followUpsRes.count ?? 0,
        opportunities: oppsRes.count ?? 0,
        dealsWon,
        revenue,
        conversionRate: (totalRes.count ?? 0) > 0 ? Math.round((dealsWon / (totalRes.count ?? 1)) * 1000) / 10 : 0,
        overdueFollowUps: overdueRes.count ?? 0,
      });
    }

    return results.sort((a, b) => b.revenue - a.revenue);
  } catch (err) {
    console.error("Error in getSalespersonPerformance:", err);
    return [];
  }
}

