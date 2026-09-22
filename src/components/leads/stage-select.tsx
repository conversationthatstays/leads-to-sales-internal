"use client";

import { useState, useTransition } from "react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { PipelineStage } from "@/types/database";
import { changeLeadStage } from "@/lib/actions/leads";
import { toast } from "sonner";
import { MarkWonDialog } from "@/components/leads/mark-won-dialog";
import { MarkLostDialog } from "@/components/leads/mark-lost-dialog";

export function StageSelect({
  leadId, currentStageId, stages,
}: { leadId: string; currentStageId: string | null; stages: PipelineStage[] }) {
  const [pending, startTransition] = useTransition();
  const [wonOpen, setWonOpen] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);
  const [pendingStage, setPendingStage] = useState<PipelineStage | null>(null);

  function handleChange(stageId: string | null) {
    const stage = stages.find((s) => s.id === stageId);
    if (!stage) return;

    if (stage.is_won) { setPendingStage(stage); setWonOpen(true); return; }
    if (stage.is_lost) { setPendingStage(stage); setLostOpen(true); return; }

    startTransition(async () => {
      await changeLeadStage(leadId, stage.id, stage.label);
      toast.success(`Stage updated to ${stage.label}`);
    });
  }

  return (
    <>
      <Select value={currentStageId ?? undefined} onValueChange={handleChange} disabled={pending}>
        <SelectTrigger className="w-[170px]"><SelectValue placeholder="Stage" /></SelectTrigger>
        <SelectContent>
          {stages.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                {s.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {pendingStage && (
        <>
          <MarkWonDialog leadId={leadId} wonStageId={pendingStage.id} open={wonOpen} onOpenChange={setWonOpen} />
          <MarkLostDialog leadId={leadId} lostStageId={pendingStage.id} open={lostOpen} onOpenChange={setLostOpen} />
        </>
      )}
    </>
  );
}
