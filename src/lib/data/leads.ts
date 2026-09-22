import { createClient } from "@/lib/supabase/server";
import type { Lead, LeadActivity, LeadNote } from "@/types/database";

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
}

export async function getLeadById(id: string): Promise<Lead | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("leads").select(LEAD_SELECT).eq("id", id).maybeSingle();
  return data as unknown as Lead | null;
}

export async function getLeadActivities(leadId: string): Promise<LeadActivity[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("lead_activities")
    .select("*, actor:profiles!lead_activities_created_by_fkey(full_name, avatar_url)")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  return (data as unknown as LeadActivity[]) ?? [];
}

export async function getLeadNotes(leadId: string): Promise<LeadNote[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("lead_notes")
    .select("*, actor:profiles!lead_notes_created_by_fkey(full_name, avatar_url)")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  return (data as unknown as LeadNote[]) ?? [];
}
