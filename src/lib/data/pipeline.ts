import { createClient } from "@/lib/supabase/server";
import type { Lead, PipelineStage } from "@/types/database";
import { DEMO_MODE } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getPipelineBoard(): Promise<{ stages: PipelineStage[]; leadsByStage: Record<string, Lead[]> }> {
  if (DEMO_MODE) {
    const stages = [...demo.pipelineStages].sort((a, b) => a.position - b.position);
    const leads = demo.allLeadsHydrated();
    const leadsByStage: Record<string, Lead[]> = {};
    for (const s of stages) leadsByStage[s.id] = [];
    for (const l of leads) if (l.stage_id && leadsByStage[l.stage_id]) leadsByStage[l.stage_id].push(l);
    return { stages, leadsByStage };
  }

  try {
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
  } catch (err) {
    console.error("Error in getPipelineBoard:", err);
    return { stages: [], leadsByStage: {} };
  }
}
