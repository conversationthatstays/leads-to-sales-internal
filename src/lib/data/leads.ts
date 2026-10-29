import { createClient } from "@/lib/supabase/server";
import type { Lead, LeadActivity, LeadNote } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

const LEAD_SELECT = `
  *,
  assigned_profile:profiles!leads_assigned_to_fkey(id, full_name, avatar_url),
  stage:pipeline_stages(id, key, label, color, is_won, is_lost),
  source:lead_sources(id, name),
  product:products(id, name)
`;

export interface LeadFilters {
  search?: string;
  stageKey?: string;
  priority?: string;
  sourceId?: string;
  assignedTo?: string;
  minValue?: number;
  maxValue?: number;
  status?: string;
}

export async function getLeads(filters: LeadFilters = {}, page = 1, pageSize = 25) {
  if (await isDemoSession()) {
    let leads = demo.allLeadsHydrated();
    if (filters.search) {
      const q = filters.search.toLowerCase();
      leads = leads.filter((l) =>
        [l.customer_name, l.company_name, l.phone, l.email, l.lead_code].some((v) => v?.toLowerCase().includes(q))
      );
    }
    if (filters.priority) leads = leads.filter((l) => l.priority === filters.priority);
    if (filters.sourceId) leads = leads.filter((l) => l.lead_source_id === filters.sourceId);
    if (filters.assignedTo) leads = leads.filter((l) => l.assigned_to === filters.assignedTo);
    if (filters.status) leads = leads.filter((l) => l.status === filters.status);
    if (filters.minValue) leads = leads.filter((l) => (l.estimated_deal_value ?? 0) >= filters.minValue!);
    if (filters.maxValue) leads = leads.filter((l) => (l.estimated_deal_value ?? 0) <= filters.maxValue!);
    if (filters.stageKey) leads = leads.filter((l) => l.stage?.key === filters.stageKey);

    const total = leads.length;
    const from = (page - 1) * pageSize;
    return { leads: leads.slice(from, from + pageSize), total };
  }

  try {
    const supabase = await createClient();
    let query = supabase.from("leads").select(LEAD_SELECT, { count: "exact" }).eq("is_archived", false);

    if (filters.search) {
      const like = `%${filters.search}%`;
      query = query.or(`customer_name.ilike.${like},company_name.ilike.${like},phone.ilike.${like},email.ilike.${like},lead_code.ilike.${like}`);
    }
    if (filters.priority) query = query.eq("priority", filters.priority);
    if (filters.sourceId) query = query.eq("lead_source_id", filters.sourceId);
    if (filters.assignedTo) query = query.eq("assigned_to", filters.assignedTo);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.minValue) query = query.gte("estimated_deal_value", filters.minValue);
    if (filters.maxValue) query = query.lte("estimated_deal_value", filters.maxValue);

    if (filters.stageKey) {
      const { data: stage } = await supabase.from("pipeline_stages").select("id").eq("key", filters.stageKey).maybeSingle();
      if (stage) query = query.eq("stage_id", stage.id);
    }

    const from = (page - 1) * pageSize;
    const { data, count } = await query.order("created_at", { ascending: false }).range(from, from + pageSize - 1);

    return { leads: (data as unknown as Lead[]) ?? [], total: count ?? 0 };
  } catch (err) {
    console.error("Error in getLeads:", err);
    return { leads: [], total: 0 };
  }
}

export async function getLeadById(id: string): Promise<Lead | null> {
  if (await isDemoSession()) return demo.leadByIdHydrated(id);
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("leads").select(LEAD_SELECT).eq("id", id).maybeSingle();
    return data as unknown as Lead | null;
  } catch (err) {
    console.error("Error in getLeadById:", err);
    return null;
  }
}

export async function getLeadActivities(leadId: string): Promise<LeadActivity[]> {
  if (await isDemoSession()) {
    return demo.leadActivities
      .filter((a) => a.lead_id === leadId)
      .map((a) => ({ ...a, actor: demo.profiles.find((p) => p.id === a.created_by) ?? null }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("lead_activities")
      .select("*, actor:profiles!lead_activities_created_by_fkey(full_name, avatar_url)")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false });
    return (data as unknown as LeadActivity[]) ?? [];
  } catch (err) {
    console.error("Error in getLeadActivities:", err);
    return [];
  }
}

export async function getLeadNotes(leadId: string): Promise<LeadNote[]> {
  if (await isDemoSession()) {
    return demo.leadNotes
      .filter((n) => n.lead_id === leadId)
      .map((n) => ({ ...n, actor: demo.profiles.find((p) => p.id === n.created_by) ?? null }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("lead_notes")
      .select("*, actor:profiles!lead_notes_author_id_fkey(full_name, avatar_url)")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false });

    return ((data ?? []) as any[]).map((n) => ({
      ...n,
      body: n.content ?? n.body ?? "",
      created_by: n.author_id ?? n.created_by,
    })) as LeadNote[];
  } catch (err) {
    console.error("Error in getLeadNotes:", err);
    return [];
  }
}
