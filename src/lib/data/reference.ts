import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { LeadSource, PipelineStage, Product, Profile } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

const REFERENCE_CACHE_TTL_MS = 60 * 1000; // 60s in-memory cache

let cachedStages: { data: PipelineStage[]; expires: number } | null = null;
let cachedSources: { data: LeadSource[]; expires: number } | null = null;
let cachedProducts: { data: Product[]; expires: number } | null = null;
let cachedProfiles: { data: Profile[]; expires: number } | null = null;

// User notification cache (15s TTL)
const notifCache = new Map<string, { count: number; list: any[]; expires: number }>();

export const getPipelineStages = cache(async (): Promise<PipelineStage[]> => {
  if (await isDemoSession()) return [...demo.pipelineStages].sort((a, b) => a.position - b.position);
  if (cachedStages && cachedStages.expires > Date.now()) return cachedStages.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("pipeline_stages").select("*").eq("is_active", true).order("position");
    if (error) console.error("Error in getPipelineStages:", error.message);
    const result = (data ?? []) as PipelineStage[];
    if (result.length > 0) cachedStages = { data: result, expires: Date.now() + REFERENCE_CACHE_TTL_MS };
    return result;
  } catch (err) {
    console.error("Error in getPipelineStages:", err);
    return [];
  }
});

export const getLeadSources = cache(async (): Promise<LeadSource[]> => {
  if (await isDemoSession()) return demo.leadSources;
  if (cachedSources && cachedSources.expires > Date.now()) return cachedSources.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("lead_sources").select("*").eq("is_active", true).order("name");
    if (error) console.error("Error in getLeadSources:", error.message);
    const result = (data ?? []) as LeadSource[];
    if (result.length > 0) cachedSources = { data: result, expires: Date.now() + REFERENCE_CACHE_TTL_MS };
    return result;
  } catch (err) {
    console.error("Error in getLeadSources:", err);
    return [];
  }
});

export const getProducts = cache(async (): Promise<Product[]> => {
  if (await isDemoSession()) return demo.products;
  if (cachedProducts && cachedProducts.expires > Date.now()) return cachedProducts.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("products").select("*").eq("is_active", true).order("name");
    if (error) console.error("Error in getProducts:", error.message);
    const result = (data ?? []) as Product[];
    if (result.length > 0) cachedProducts = { data: result, expires: Date.now() + REFERENCE_CACHE_TTL_MS };
    return result;
  } catch (err) {
    console.error("Error in getProducts:", err);
    return [];
  }
});

export const getProfiles = cache(async (): Promise<Profile[]> => {
  if (await isDemoSession()) return demo.profiles;
  if (cachedProfiles && cachedProfiles.expires > Date.now()) return cachedProfiles.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("profiles").select("*").eq("is_active", true).order("full_name");
    if (error) console.error("Error in getProfiles:", error.message);
    const result = (data ?? []) as Profile[];
    if (result.length > 0) cachedProfiles = { data: result, expires: Date.now() + REFERENCE_CACHE_TTL_MS };
    return result;
  } catch (err) {
    console.error("Error in getProfiles:", err);
    return [];
  }
});

export const getRecentNotifications = cache(async (userId: string, limit = 20) => {
  if (await isDemoSession()) {
    return demo.notifications
      .filter((n) => n.recipient_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }

  const cached = notifCache.get(userId);
  if (cached && cached.expires > Date.now()) return cached.list.slice(0, limit);

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    const list = data ?? [];
    const prev = notifCache.get(userId);
    notifCache.set(userId, {
      count: prev?.count ?? 0,
      list,
      expires: Date.now() + 15 * 1000,
    });
    return list;
  } catch (err) {
    console.error("Error in getRecentNotifications:", err);
    return [];
  }
});

export const getUnreadNotificationCount = cache(async (userId: string): Promise<number> => {
  if (await isDemoSession()) return demo.notifications.filter((n) => n.recipient_id === userId && !n.is_read).length;

  const cached = notifCache.get(userId);
  if (cached && cached.expires > Date.now()) return cached.count;

  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .eq("is_read", false);

    const countVal = count ?? 0;
    const prev = notifCache.get(userId);
    notifCache.set(userId, {
      count: countVal,
      list: prev?.list ?? [],
      expires: Date.now() + 15 * 1000,
    });
    return countVal;
  } catch (err) {
    console.error("Error in getUnreadNotificationCount:", err);
    return 0;
  }
});
