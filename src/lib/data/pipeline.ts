import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Lead, PipelineStage } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { getPipelineStages } from "@/lib/data/reference";

export const getPipelineBoard = cache(async (): Promise<{ stages: PipelineStage[]; leadsByStage: Record<string, Lead[]> }> => {
  if (await isDemoSession()) {
    const stages = await getPipelineStages();
    const leads = demo.allLeadsHydrated();
    const leadsByStage: Record<string, Lead[]> = {};
    for (const s of stages) leadsByStage[s.id] = [];
    for (const l of leads) if (l.stage_id && leadsByStage[l.stage_id]) leadsByStage[l.stage_id].push(l);
    return { stages, leadsByStage };
  }

  try {
    const [stages, supabase] = await Promise.all([
      getPipelineStages(),
      createClient(),
    ]);

    const { data: leads } = await supabase
      .from("leads")
      .select(`
        *,
        assigned_profile:profiles!leads_assigned_to_fkey(id, full_name, avatar_url),
        stage:pipeline_stages(id, key, label, color, is_won, is_lost)
      `)
      .eq("is_archived", false)
      .order("created_at", { ascending: false });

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
});
