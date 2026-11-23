"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" as const };
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (me?.role !== "admin") return { error: "Only admins can manage groups" as const };
  return { supabase, userId: user.id };
}

export async function createGroup(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Group name is required" };
  const ctx = await requireAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { error } = await ctx.supabase.from("groups").insert({ name: trimmed, created_by: ctx.userId });
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function deleteGroup(groupId: string) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { error } = await ctx.supabase.from("groups").delete().eq("id", groupId);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  revalidatePath("/leads");
  return { success: true };
}

export async function addGroupMember(groupId: string, userId: string) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { error } = await ctx.supabase.from("group_members").insert({ group_id: groupId, user_id: userId });
  if (error) return { error: error.code === "23505" ? "Already in this group" : error.message };
  revalidatePath("/settings");
  revalidatePath("/leads");
  return { success: true };
}

export async function removeGroupMember(groupId: string, userId: string) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { error } = await ctx.supabase.from("group_members").delete().eq("group_id", groupId).eq("user_id", userId);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  revalidatePath("/leads");
  return { success: true };
}
