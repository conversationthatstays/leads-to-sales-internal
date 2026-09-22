"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateProfile(patch: { full_name?: string; phone?: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function updateUserRole(userId: string, role: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function toggleUserActive(userId: string, isActive: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: isActive }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function createLeadSource(name: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("lead_sources").insert({ name });
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function createProduct(input: { name: string; unit_rate: number; tax_rate: number; sku?: string }) {
  const supabase = await createClient();
  const { error } = await supabase.from("products").insert(input);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}
