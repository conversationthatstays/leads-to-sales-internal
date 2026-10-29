import { createClient } from "@/lib/supabase/server";
import type { Lead, PipelineStage } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getPipelineBoard(): Promise<{ stages: PipelineStage[]; leadsByStage: Record<string, Lead[]> }> {
  if (await isDemoSession()) {
    const stages = [...demo.pipelineStages].sort((a, b) => a.position - b.position);
    const leads = demo.allLeadsHydrated();
    const leadsByStage: Record<string, Lead[]> = {};
    for (const s of stages) leadsByStage[s.id] = [];
    for (const l of leads) if (l.stage_id && leadsByStage[l.stage_id]) leadsByStage[l.stage_id].push(l);
    return { stages, leadsByStage };
  }

  try {
    const supabase = await createClient();

    const [{ data: dbStages }, { data: leads }] = await Promise.all([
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

    const stages = (dbStages && dbStages.length > 0)
      ? (dbStages as PipelineStage[])
      : ([...demo.pipelineStages].sort((a, b) => a.position - b.position) as PipelineStage[]);

    const leadsByStage: Record<string, Lead[]> = {};
    for (const s of stages) leadsByStage[s.id] = [];
    for (const l of (leads as unknown as Lead[]) ?? []) {
      if (l.stage_id && leadsByStage[l.stage_id]) leadsByStage[l.stage_id].push(l);
    }

    return { stages, leadsByStage };
  } catch (err) {
    console.error("Error in getPipelineBoard:", err);
    const stages = [...demo.pipelineStages].sort((a, b) => a.position - b.position) as PipelineStage[];
    const leadsByStage: Record<string, Lead[]> = {};
    for (const s of stages) leadsByStage[s.id] = [];
    return { stages, leadsByStage };
  }
}
