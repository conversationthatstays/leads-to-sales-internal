"use client";

import { useMemo, useState, useTransition } from "react";
import type { Lead, PipelineStage } from "@/types/database";
import { DealCard } from "@/components/pipeline/deal-card";
import { changeLeadStage } from "@/lib/actions/leads";
import { formatInrCompact } from "@/lib/format";
import { toast } from "sonner";
import { MarkWonDialog } from "@/components/leads/mark-won-dialog";
import { MarkLostDialog } from "@/components/leads/mark-lost-dialog";
import { cn } from "@/lib/utils";
import {
  Select, SelectContent, SelectItem, SelectTrigger,
} from "@/components/ui/select";

export function PipelineBoard({
  stages, leadsByStage: initialLeadsByStage,
}: { stages: PipelineStage[]; leadsByStage: Record<string, Lead[]> }) {
  const [leadsByStage, setLeadsByStage] = useState(initialLeadsByStage);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [wonTarget, setWonTarget] = useState<{ leadId: string; stageId: string } | null>(null);
  const [lostTarget, setLostTarget] = useState<{ leadId: string; stageId: string } | null>(null);

  const stageTotals = useMemo(() => {
    const totals: Record<string, { count: number; value: number }> = {};
    for (const s of stages) {
      const leads = leadsByStage[s.id] ?? [];
      totals[s.id] = { count: leads.length, value: leads.reduce((sum, l) => sum + (l.estimated_deal_value ?? 0), 0) };
    }
    return totals;
  }, [stages, leadsByStage]);

  function moveLeadOptimistic(leadId: string, fromStageId: string, toStageId: string) {
    setLeadsByStage((prev) => {
      const lead = prev[fromStageId]?.find((l) => l.id === leadId);
      if (!lead) return prev;
      return {
        ...prev,
        [fromStageId]: prev[fromStageId].filter((l) => l.id !== leadId),
        [toStageId]: [{ ...lead, stage_id: toStageId }, ...(prev[toStageId] ?? [])],
      };
    });
  }

  function handleDrop(targetStage: PipelineStage) {
    setDragOverStage(null);
    if (!draggingId) return;
    const fromStageId = Object.keys(leadsByStage).find((sid) => leadsByStage[sid].some((l) => l.id === draggingId));
    if (!fromStageId || fromStageId === targetStage.id) { setDraggingId(null); return; }

    if (targetStage.is_won) { setWonTarget({ leadId: draggingId, stageId: targetStage.id }); setDraggingId(null); return; }
    if (targetStage.is_lost) { setLostTarget({ leadId: draggingId, stageId: targetStage.id }); setDraggingId(null); return; }

    moveLeadOptimistic(draggingId, fromStageId, targetStage.id);
    startTransition(async () => {
      await changeLeadStage(draggingId, targetStage.id, targetStage.label);
      toast.success(`Moved to ${targetStage.label}`);
    });
    setDraggingId(null);
  }

  function handleKeyboardMove(lead: Lead, toStageId: string | null) {
    if (!toStageId || toStageId === lead.stage_id) return;
    const targetStage = stages.find((s) => s.id === toStageId);
    if (!targetStage || !lead.stage_id) return;

    if (targetStage.is_won) { setWonTarget({ leadId: lead.id, stageId: targetStage.id }); return; }
    if (targetStage.is_lost) { setLostTarget({ leadId: lead.id, stageId: targetStage.id }); return; }

    moveLeadOptimistic(lead.id, lead.stage_id, targetStage.id);
    startTransition(async () => {
      await changeLeadStage(lead.id, targetStage.id, targetStage.label);
      toast.success(`Moved to ${targetStage.label}`);
    });
  }

  return (
    <>
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin -mx-1 px-1">
        {stages.map((stage) => {
          const leads = leadsByStage[stage.id] ?? [];
          const totals = stageTotals[stage.id];
          return (
            <div
              key={stage.id}
              onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage.id); }}
              onDragLeave={() => setDragOverStage((s) => (s === stage.id ? null : s))}
              onDrop={(e) => { e.preventDefault(); handleDrop(stage); }}
              className={cn(
                "flex w-[280px] shrink-0 flex-col rounded-xl border border-border bg-secondary/30 transition-colors",
                dragOverStage === stage.id && "border-primary bg-primary/5"
              )}
            >
              <div className="flex items-center justify-between px-3 py-2.5 sticky top-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ background: stage.color }} />
                  <span className="text-sm font-medium truncate">{stage.label}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{totals.count}</span>
                </div>
              </div>
              <p className="px-3 pb-2 text-xs text-muted-foreground">{formatInrCompact(totals.value)}</p>

              <div className="flex-1 space-y-2 px-2 pb-2 min-h-[120px]">
                {leads.map((lead) => (
                  <div key={lead.id} className="group relative">
                    <DealCard
                      lead={lead}
                      draggable
                      isDragging={draggingId === lead.id}
                      onDragStart={(e) => { setDraggingId(lead.id); e.dataTransfer.effectAllowed = "move"; }}
                      onDragEnd={() => setDraggingId(null)}
                    />
                    <div className="absolute top-2 right-2 opacity-0 group-focus-within:opacity-100 sm:opacity-0">
                      <Select value={stage.id} onValueChange={(v) => handleKeyboardMove(lead, v)}>
                        <SelectTrigger className="h-6 w-6 p-0 [&>svg]:hidden border-none bg-transparent" aria-label={`Change stage for ${lead.customer_name}`} />
                        <SelectContent>
                          {stages.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {wonTarget && (
        <MarkWonDialog
          leadId={wonTarget.leadId}
          wonStageId={wonTarget.stageId}
          open={!!wonTarget}
          onOpenChange={(o) => !o && setWonTarget(null)}
        />
      )}
      {lostTarget && (
        <MarkLostDialog
          leadId={lostTarget.leadId}
          lostStageId={lostTarget.stageId}
          open={!!lostTarget}
          onOpenChange={(o) => !o && setLostTarget(null)}
        />
      )}
    </>
  );
}
