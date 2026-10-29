"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { LeadPriority, TaskItem } from "@/types/database";
import { isDemoSession, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";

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
  if (await isDemoSession()) {
    const cookieStore = await cookies();
    const userId = cookieStore.get(DEMO_USER_COOKIE_NAME)?.value || demo.DEMO_USER_ID;
    const task: TaskItem = {
      id: demo.newId(),
      title: input.title,
      assigned_to: input.assigned_to ?? userId,
      priority: input.priority,
      due_date: input.due_date ?? demo.dateOnly(demo.inDays(2)),
      status: "todo",
      lead_id: input.lead_id ?? null,
      customer_id: input.customer_id ?? null,
      notes: input.notes ?? null,
      created_by: userId,
      created_at: demo.now(),
      updated_at: demo.now(),
    };
    demo.tasks.unshift(task);

    if (input.assigned_to && input.assigned_to !== userId) {
      demo.notifications.unshift({
        id: demo.newId(),
        recipient_id: input.assigned_to,
        type: "task_assigned",
        title: "New task assigned",
        body: input.title,
        link: "/tasks",
        is_read: false,
        created_at: demo.now(),
      });
    }

    revalidatePath("/tasks");
    revalidatePath("/dashboard");
    return { data: task };
  }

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
  if (await isDemoSession()) {
    const task = demo.tasks.find((t) => t.id === id);
    if (task) {
      task.status = status as any;
      task.updated_at = demo.now();
    }
    revalidatePath("/tasks");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/tasks");
  return { success: true };
}

