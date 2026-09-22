import { createClient } from "@/lib/supabase/server";
import type { AuditLog } from "@/types/database";

export async function getAuditLogs(limit = 50): Promise<AuditLog[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*, actor:profiles!audit_logs_actor_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as unknown as AuditLog[]) ?? [];
}
