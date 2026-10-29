import { createClient } from "@/lib/supabase/server";
import type { AuditLog } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getAuditLogs(limit = 50): Promise<AuditLog[]> {
  if (await isDemoSession()) {
    return demo.auditLogs
      .map((a) => ({
        ...a,
        actor: demo.profiles.find((p) => p.id === a.actor_id) ?? null,
      }))
      .slice(0, limit);
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("audit_logs")
      .select("*, actor:profiles!audit_logs_actor_id_fkey(full_name)")
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data as unknown as AuditLog[]) ?? [];
  } catch (err) {
    console.error("Error in getAuditLogs:", err);
    return [];
  }
}

