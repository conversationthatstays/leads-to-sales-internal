"use client";

import Link from "next/link";
import type { Lead } from "@/types/database";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatInrCompact, formatDateTime, initials } from "@/lib/format";
import { CalendarClock } from "lucide-react";
import { Card3D } from "@/components/3d/card-3d";

function leadAgeDays(createdAt: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000));
}

export function DealCard({
  lead, draggable, onDragStart, onDragEnd, isDragging,
}: {
  lead: Lead;
  draggable: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  isDragging: boolean;
}) {
  const overdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date();

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`cursor-grab active:cursor-grabbing ${isDragging ? "opacity-40" : "opacity-100"}`}
    >
      <Card3D intensity={8} glare={true}>
        <div className="rounded-xl border border-border/80 bg-card/95 p-3.5 shadow-sm backdrop-blur-sm transition-all hover:border-primary/40 hover:shadow-lg dark:bg-card/85">
          <Link href={`/leads/${lead.id}`} className="block">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold truncate">{lead.company_name ?? lead.customer_name}</p>
              <PriorityBadge priority={lead.priority} />
            </div>
            <p className="text-xs text-muted-foreground truncate mt-0.5">{lead.customer_name}</p>
            <p className="text-base font-bold mt-2 tabular-nums text-foreground">{formatInrCompact(lead.estimated_deal_value ?? 0)}</p>

            <div className="mt-2.5 flex items-center justify-between">
              {lead.assigned_profile ? (
                <div className="flex items-center gap-1.5">
                  <Avatar className="h-5 w-5"><AvatarFallback className="text-[9px]">{initials(lead.assigned_profile.full_name)}</AvatarFallback></Avatar>
                  <span className="text-[11px] text-muted-foreground truncate max-w-[80px]">{lead.assigned_profile.full_name}</span>
                </div>
              ) : <span className="text-[11px] text-muted-foreground">Unassigned</span>}
              <span className="text-[10px] text-muted-foreground">{leadAgeDays(lead.created_at)}d old</span>
            </div>

            {lead.next_follow_up_at && (
              <div className={`mt-2 flex items-center gap-1 text-[11px] ${overdue ? "text-danger font-medium" : "text-muted-foreground"}`}>
                <CalendarClock className="h-3 w-3" />
                {formatDateTime(lead.next_follow_up_at)}
              </div>
            )}
          </Link>
        </div>
      </Card3D>
    </div>
  );
}
