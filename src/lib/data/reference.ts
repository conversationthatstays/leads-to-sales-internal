import { createClient } from "@/lib/supabase/server";
import type { LeadSource, PipelineStage, Product, Profile } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getPipelineStages(): Promise<PipelineStage[]> {
  if (await isDemoSession()) return [...demo.pipelineStages].sort((a, b) => a.position - b.position);
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("pipeline_stages").select("*").eq("is_active", true).order("position");
    if (data && data.length > 0) return data as PipelineStage[];
    return [...demo.pipelineStages].sort((a, b) => a.position - b.position);
  } catch (err) {
    console.error("Error in getPipelineStages:", err);
    return [...demo.pipelineStages].sort((a, b) => a.position - b.position);
  }
}

export async function getLeadSources(): Promise<LeadSource[]> {
  if (await isDemoSession()) return demo.leadSources;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("lead_sources").select("*").eq("is_active", true).order("name");
    if (data && data.length > 0) return data as LeadSource[];
    return demo.leadSources;
  } catch (err) {
    console.error("Error in getLeadSources:", err);
    return demo.leadSources;
  }
}

export async function getProducts(): Promise<Product[]> {
  if (await isDemoSession()) return demo.products;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("products").select("*").eq("is_active", true).order("name");
    if (data && data.length > 0) return data as Product[];
    return demo.products;
  } catch (err) {
    console.error("Error in getProducts:", err);
    return demo.products;
  }
}

export async function getProfiles(): Promise<Profile[]> {
  if (await isDemoSession()) return demo.profiles;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("*").eq("is_active", true).order("full_name");
    if (data && data.length > 0) return data as Profile[];
    return demo.profiles;
  } catch (err) {
    console.error("Error in getProfiles:", err);
    return demo.profiles;
  }
}

export async function getRecentNotifications(userId: string, limit = 20) {
  if (await isDemoSession()) {
    return demo.notifications
      .filter((n) => n.recipient_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    return data ?? [];
  } catch (err) {
    console.error("Error in getRecentNotifications:", err);
    return [];
  }
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  if (await isDemoSession()) return demo.notifications.filter((n) => n.recipient_id === userId && !n.is_read).length;
  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .eq("is_read", false);
    return count ?? 0;
  } catch (err) {
    console.error("Error in getUnreadNotificationCount:", err);
    return 0;
  }
}
