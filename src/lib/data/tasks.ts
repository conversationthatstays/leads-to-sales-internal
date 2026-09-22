import { createClient } from "@/lib/supabase/server";
import type { TaskItem } from "@/types/database";

export async function getTasks(userId: string, isManager: boolean): Promise<TaskItem[]> {
  const supabase = await createClient();
  let query = supabase.from("tasks").select("*, assignee:profiles!tasks_assigned_to_fkey(id, full_name)");
  if (!isManager) query = query.eq("assigned_to", userId);
  const { data } = await query.order("due_date", { ascending: true });

  const now = new Date();
  return ((data as unknown as TaskItem[]) ?? []).map((t) => ({
    ...t,
    status: t.status === "todo" && t.due_date && new Date(t.due_date) < now ? "overdue" : t.status,
  }));
}
