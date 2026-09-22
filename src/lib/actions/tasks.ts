"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { LeadPriority } from "@/types/database";

export interface CreateTaskInput {
  title: string;
  assigned_to?: string;
  priority: LeadPriority;
  due_date?: string;
  lead_id?: string;
  customer_id?: string;
  notes?: string;
}

export async function createTask(input: CreateTaskInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("tasks")
    .insert({ ...input, created_by: user?.id, assigned_to: input.assigned_to ?? user?.id })
    .select()
    .single();

  if (error) return { error: error.message };

  if (input.assigned_to && input.assigned_to !== user?.id) {
    await supabase.from("notifications").insert({
      recipient_id: input.assigned_to,
      type: "task_assigned",
      title: "New task assigned",
      body: input.title,
      link: "/tasks",
    });
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { data };
}

export async function updateTaskStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/tasks");
  return { success: true };
}
