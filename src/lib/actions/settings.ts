"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { DEMO_MODE, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";

export async function updateProfile(patch: { full_name?: string; phone?: string }) {
  if (DEMO_MODE) {
    const cookieStore = await cookies();
    const userId = cookieStore.get(DEMO_USER_COOKIE_NAME)?.value || demo.DEMO_USER_ID;
    const profile = demo.profiles.find((p) => p.id === userId);
    if (profile) {
      if (patch.full_name) profile.full_name = patch.full_name;
      if (patch.phone !== undefined) profile.phone = patch.phone;
      profile.updated_at = demo.now();
    }
    revalidatePath("/settings");
    return { success: true };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function updateUserRole(userId: string, role: string) {
  if (DEMO_MODE) {
    const profile = demo.profiles.find((p) => p.id === userId);
    if (profile) {
      profile.role = role as any;
      profile.updated_at = demo.now();
    }
    revalidatePath("/settings");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function toggleUserActive(userId: string, isActive: boolean) {
  if (DEMO_MODE) {
    const profile = demo.profiles.find((p) => p.id === userId);
    if (profile) {
      profile.is_active = isActive;
      profile.updated_at = demo.now();
    }
    revalidatePath("/settings");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: isActive }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function createLeadSource(name: string) {
  if (DEMO_MODE) {
    demo.leadSources.push({
      id: demo.newId(),
      name,
      is_system: false,
      is_active: true,
      created_at: demo.now(),
    });
    revalidatePath("/settings");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("lead_sources").insert({ name });
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function createProduct(input: { name: string; unit_rate: number; tax_rate: number; sku?: string }) {
  if (DEMO_MODE) {
    demo.products.push({
      id: demo.newId(),
      name: input.name,
      unit_rate: input.unit_rate,
      tax_rate: input.tax_rate,
      sku: input.sku ?? `PROD-${demo.products.length + 1}`,
      description: null,
      currency: "INR",
      is_active: true,
      created_at: demo.now(),
    });
    revalidatePath("/settings");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("products").insert(input);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

