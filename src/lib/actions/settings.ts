"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { DEMO_MODE, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";
import type { AppRole, Profile } from "@/types/database";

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
      profile.role = role as AppRole;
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

export async function updateUserManager(userId: string, managerId: string | null) {
  if (DEMO_MODE) {
    const profile = demo.profiles.find((p) => p.id === userId);
    if (profile) {
      profile.manager_id = managerId;
      profile.updated_at = demo.now();
    }
    revalidatePath("/settings");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ manager_id: managerId }).eq("id", userId);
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

export async function inviteUserAction(input: {
  email: string;
  full_name: string;
  role: AppRole;
  manager_id?: string | null;
}) {
  const email = input.email.trim().toLowerCase();
  const fullName = input.full_name.trim();

  if (!email || !fullName) {
    return { error: "Name and email are required" };
  }

  if (DEMO_MODE) {
    const existing = demo.profiles.find((p) => p.email.toLowerCase() === email);
    if (existing) {
      return { error: "A user with this email already exists" };
    }
    const newProfile: Profile = {
      id: demo.newId(),
      full_name: fullName,
      email,
      phone: null,
      avatar_url: null,
      role: input.role,
      manager_id: input.manager_id ?? null,
      is_active: true,
      created_at: demo.now(),
      updated_at: demo.now(),
    };
    demo.profiles.push(newProfile);
    revalidatePath("/settings");
    return { success: true, profile: newProfile };
  }

  const supabase = await createClient();

  // In production Supabase, check if profile exists
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    return { error: "A user with this email already exists" };
  }

  // Attempt invite through auth admin API if service role is available,
  // otherwise insert profile placeholder for invited user
  const { error } = await supabase.from("profiles").insert({
    full_name: fullName,
    email,
    role: input.role,
    manager_id: input.manager_id ?? null,
    is_active: true,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  return { success: true };
}

export async function reassignUserLeads(fromUserId: string, toUserId: string) {
  if (fromUserId === toUserId) {
    return { error: "Source and destination users must be different" };
  }

  if (DEMO_MODE) {
    let count = 0;
    for (const lead of demo.leads) {
      if (lead.assigned_to === fromUserId) {
        lead.assigned_to = toUserId;
        lead.updated_at = demo.now();
        count++;
      }
    }
    revalidatePath("/leads");
    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return { success: true, count };
  }

  const supabase = await createClient();
  const { count, error } = await supabase
    .from("leads")
    .update({ assigned_to: toUserId })
    .eq("assigned_to", fromUserId);

  if (error) return { error: error.message };

  revalidatePath("/leads");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  return { success: true, count: count ?? 0 };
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

export async function createProduct(input: {
  name: string;
  category?: string;
  unit_rate: number;
  tax_rate: number;
  sku?: string;
}) {
  if (DEMO_MODE) {
    demo.products.push({
      id: demo.newId(),
      name: input.name,
      category: input.category ?? "General Products",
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
