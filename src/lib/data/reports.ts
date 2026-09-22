import { createClient } from "@/lib/supabase/server";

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
}

export async function getLeadsByStage(): Promise<LeadsByStage[]> {
  const supabase = await createClient();
  const { data: leads } = await supabase.from("leads").select("stage_id").eq("is_archived", false);
  const { data: stages } = await supabase.from("pipeline_stages").select("id, label, color, position").order("position");

  const counts = new Map<string, number>();
  for (const l of leads ?? []) {
    if (l.stage_id) counts.set(l.stage_id, (counts.get(l.stage_id) ?? 0) + 1);
  }
  return (stages ?? []).map((s) => ({ name: s.label, count: counts.get(s.id) ?? 0, color: s.color }));
}

export async function getWonVsLost(): Promise<{ name: string; value: number }[]> {
  const supabase = await createClient();
  const [won, lost] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "won"),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "lost"),
  ]);
  return [
    { name: "Won", value: won.count ?? 0 },
    { name: "Lost", value: lost.count ?? 0 },
  ];
}

export async function getLostReasons(): Promise<{ reason: string; count: number }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("leads").select("lost_reason").eq("status", "lost").not("lost_reason", "is", null);
  const counts = new Map<string, number>();
  for (const l of data ?? []) {
    const reason = l.lost_reason ?? "Other";
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);
}

export async function getSalesCycleAndDealSize(): Promise<{ avgDealSize: number; avgSalesCycleDays: number }> {
  const supabase = await createClient();
  const { data: won } = await supabase.from("leads").select("actual_sales_value, created_at, updated_at").eq("status", "won");
  if (!won || won.length === 0) return { avgDealSize: 0, avgSalesCycleDays: 0 };

  const avgDealSize = won.reduce((sum, l) => sum + (l.actual_sales_value ?? 0), 0) / won.length;
  const avgSalesCycleDays =
    won.reduce((sum, l) => sum + (new Date(l.updated_at).getTime() - new Date(l.created_at).getTime()) / 86400000, 0) / won.length;

  return { avgDealSize, avgSalesCycleDays: Math.round(avgSalesCycleDays) };
}

export async function getSalespersonPerformance(): Promise<SalespersonPerformance[]> {
  const supabase = await createClient();
  const { data: profiles } = await supabase.from("profiles").select("id, full_name").eq("role", "sales_executive").eq("is_active", true);

  const results: SalespersonPerformance[] = [];

  for (const p of profiles ?? []) {
    const [leadsRes, followUpsRes, oppsRes, wonRes, totalRes, salesRes, overdueRes] = await Promise.all([
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("assigned_to", p.id),
      supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("owner_id", p.id).eq("status", "completed"),
      supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("salesperson_id", p.id),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("assigned_to", p.id).eq("status", "won"),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("assigned_to", p.id),
      supabase.from("sales").select("amount").eq("salesperson_id", p.id),
      supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("owner_id", p.id).eq("status", "scheduled").lt("scheduled_at", new Date().toISOString()),
    ]);

    const leadsAssigned = leadsRes.count ?? 0;
    const dealsWon = wonRes.count ?? 0;
    const revenue = (salesRes.data ?? []).reduce((sum, s) => sum + (s.amount ?? 0), 0);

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
}
