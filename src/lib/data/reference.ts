import { createClient } from "@/lib/supabase/server";
import type { LeadSource, PipelineStage, Product, Profile } from "@/types/database";
import { DEMO_MODE } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getPipelineStages(): Promise<PipelineStage[]> {
  if (DEMO_MODE) return [...demo.pipelineStages].sort((a, b) => a.position - b.position);
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("pipeline_stages").select("*").eq("is_active", true).order("position");
    return (data as PipelineStage[]) ?? [];
  } catch (err) {
    console.error("Error in getPipelineStages:", err);
    return [];
  }
}

export async function getLeadSources(): Promise<LeadSource[]> {
  if (DEMO_MODE) return demo.leadSources;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("lead_sources").select("*").eq("is_active", true).order("name");
    return (data as LeadSource[]) ?? [];
  } catch (err) {
    console.error("Error in getLeadSources:", err);
    return [];
  }
}

export async function getProducts(): Promise<Product[]> {
  if (DEMO_MODE) return demo.products;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("products").select("*").eq("is_active", true).order("name");
    return (data as Product[]) ?? [];
  } catch (err) {
    console.error("Error in getProducts:", err);
    return [];
  }
}

export async function getProfiles(): Promise<Profile[]> {
  if (DEMO_MODE) return demo.profiles;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("*").eq("is_active", true).order("full_name");
    return (data as Profile[]) ?? [];
  } catch (err) {
    console.error("Error in getProfiles:", err);
    return [];
  }
}

export async function getRecentNotifications(userId: string, limit = 20) {
  if (DEMO_MODE) {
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
  if (DEMO_MODE) return demo.notifications.filter((n) => n.recipient_id === userId && !n.is_read).length;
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
