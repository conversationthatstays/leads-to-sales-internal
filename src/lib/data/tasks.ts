import { createClient } from "@/lib/supabase/server";
import type { TaskItem } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getTasks(userId: string, isManager: boolean): Promise<TaskItem[]> {
  const now = new Date();

  if (await isDemoSession()) {
    let list = demo.tasks.map((t) => ({
      ...t,
      assignee: demo.profiles.find((p) => p.id === t.assigned_to) ?? null,
    }));
    if (!isManager) {
      list = list.filter((t) => t.assigned_to === userId);
    }
    return list
      .map((t) => ({
        ...t,
        status: t.status === "todo" && t.due_date && new Date(t.due_date) < now ? ("overdue" as const) : t.status,
      }))
      .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
  }

  try {
    const supabase = await createClient();
    let query = supabase.from("tasks").select("*, assignee:profiles!tasks_assigned_to_fkey(id, full_name)");
    if (!isManager) query = query.eq("assigned_to", userId);
    const { data } = await query.order("due_date", { ascending: true });

    return ((data as unknown as any[]) ?? []).map((t) => {
      const isOverdue = (t.status === "pending" || t.status === "todo") && t.due_date && new Date(t.due_date) < now;
      return {
        ...t,
        status: isOverdue ? "overdue" : (t.status === "pending" ? "todo" : t.status),
      };
    }) as TaskItem[];
  } catch (err) {
    console.error("Error in getTasks:", err);
    return [];
  }
}

