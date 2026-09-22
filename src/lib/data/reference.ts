import { createClient } from "@/lib/supabase/server";
import type { LeadSource, PipelineStage, Product, Profile } from "@/types/database";

export async function getPipelineStages(): Promise<PipelineStage[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("pipeline_stages").select("*").eq("is_active", true).order("position");
  return (data as PipelineStage[]) ?? [];
}

export async function getLeadSources(): Promise<LeadSource[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("lead_sources").select("*").eq("is_active", true).order("name");
  return (data as LeadSource[]) ?? [];
}

export async function getProducts(): Promise<Product[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("*").eq("is_active", true).order("name");
  return (data as Product[]) ?? [];
}

export async function getProfiles(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("is_active", true).order("full_name");
  return (data as Profile[]) ?? [];
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .eq("is_read", false);
  return count ?? 0;
}
