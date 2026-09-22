import { createClient } from "@/lib/supabase/server";
import type { Lead, PipelineStage } from "@/types/database";

export async function getPipelineBoard(): Promise<{ stages: PipelineStage[]; leadsByStage: Record<string, Lead[]> }> {
  const supabase = await createClient();

  const [{ data: stages }, { data: leads }] = await Promise.all([
    supabase.from("pipeline_stages").select("*").eq("is_active", true).order("position"),
    supabase
      .from("leads")
      .select(`
        *,
        assigned_profile:profiles!leads_assigned_to_fkey(id, full_name, avatar_url),
        stage:pipeline_stages(id, key, label, color, is_won, is_lost)
      `)
      .eq("is_archived", false)
      .order("created_at", { ascending: false }),
  ]);

  const leadsByStage: Record<string, Lead[]> = {};
  for (const s of stages ?? []) leadsByStage[s.id] = [];
  for (const l of (leads as unknown as Lead[]) ?? []) {
    if (l.stage_id && leadsByStage[l.stage_id]) leadsByStage[l.stage_id].push(l);
  }

  return { stages: (stages as PipelineStage[]) ?? [], leadsByStage };
}
