"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isDemoSession, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";
import type { AppRole, Profile } from "@/types/database";
import { sendUserAddedEmail } from "@/lib/email/send-invite-email";

export async function updateProfile(patch: { full_name?: string; phone?: string }) {
  if (await isDemoSession()) {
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
  if (await isDemoSession()) {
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
  if (await isDemoSession()) {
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
  if (await isDemoSession()) {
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
  password?: string | null;
}) {
  const email = input.email.trim().toLowerCase();
  const fullName = input.full_name.trim();
  const initialPassword = input.password?.trim() || "Welcome@123";

  if (!email || !fullName) {
    return { error: "Name and email are required" };
  }

  // Get current admin user's name to personalize the notification email
  let adminName = "Workspace Administrator";
  try {
    const supabase = await createClient();
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    if (currentUser) {
      const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", currentUser.id).maybeSingle();
      if (prof?.full_name) adminName = prof.full_name;
      else if (currentUser.user_metadata?.full_name) adminName = currentUser.user_metadata.full_name;
    }
  } catch {
    // fallback to default
  }

  // 1. Interactive Demo Session Check
  if (await isDemoSession()) {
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

    // Send email notification saying user is added
    const emailResult = await sendUserAddedEmail({
      email,
      fullName,
      role: input.role,
      password: initialPassword,
      invitedByName: adminName,
    });

    revalidatePath("/settings");
    return { success: true, profile: newProfile, emailResult };
  }

  // 2. Production Supabase Mode
  try {
    const admin = createAdminClient();
    if (admin) {
      const { data: existingProfile } = await admin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (existingProfile) {
        return { error: "A user with this email already exists" };
      }

      // Create user via Admin API with a confirmed email and known initial password
      const { data: authUser, error: authError } = await admin.auth.admin.createUser({
        email,
        password: initialPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: input.role,
        },
      });

      if (authError) {
        // Fallback: check if user already existed in auth.users
        const { data: listData } = await admin.auth.admin.listUsers();
        const matched = listData?.users?.find((u: { email?: string; id: string }) => u.email?.toLowerCase() === email);
        if (matched) {
          await admin.from("profiles").upsert({
            id: matched.id,
            full_name: fullName,
            email,
            role: input.role,
            manager_id: input.manager_id ?? null,
            is_active: true,
          });

          // Send email notification saying user is added
          const emailResult = await sendUserAddedEmail({
            email,
            fullName,
            role: input.role,
            password: initialPassword,
            invitedByName: adminName,
          });

          revalidatePath("/settings");
          return { success: true, emailResult };
        }
        return { error: authError.message };
      }

      if (authUser?.user) {
        await admin.from("profiles").upsert({
          id: authUser.user.id,
          full_name: fullName,
          email,
          role: input.role,
          manager_id: input.manager_id ?? null,
          is_active: true,
        });
      }

      // Send email notification saying user is added
      const emailResult = await sendUserAddedEmail({
        email,
        fullName,
        role: input.role,
        password: initialPassword,
        invitedByName: adminName,
      });

      revalidatePath("/settings");
      return { success: true, emailResult };
    }

    // Standard client attempt
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return { error: "A user with this email already exists" };
    }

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

    // Send email notification saying user is added
    const emailResult = await sendUserAddedEmail({
      email,
      fullName,
      role: input.role,
      password: initialPassword,
      invitedByName: adminName,
    });

    revalidatePath("/settings");
    return { success: true, emailResult };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to invite user";
    return { error: msg };
  }
}


export async function reassignUserLeads(fromUserId: string, toUserId: string) {
  if (fromUserId === toUserId) {
    return { error: "Source and destination users must be different" };
  }

  if (await isDemoSession()) {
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
  if (await isDemoSession()) {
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
  if (await isDemoSession()) {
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

