import Link from "next/link";
import type { FollowUp } from "@/types/database";
import { PriorityBadge } from "@/components/shared/priority-badge";
import { FOLLOW_UP_STATUS_STYLES } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { CompleteFollowUpDialog } from "@/components/followups/complete-followup-dialog";
import { Phone, Mail, MessageCircle, Users2 } from "lucide-react";

const METHOD_ICON = { call: Phone, email: Mail, whatsapp: MessageCircle, meeting: Users2, other: Phone } as const;

export function FollowUpRow({ followUp, showComplete = true }: { followUp: FollowUp; showComplete?: boolean }) {
  const Icon = METHOD_ICON[followUp.method];
  const isOverdue = followUp.status === "scheduled" && new Date(followUp.scheduled_at) < new Date();
  const status = isOverdue ? "missed" : followUp.status;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-border bg-card p-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <Link href={`/leads/${followUp.lead_id}`} className="font-medium text-sm hover:text-primary transition-colors">
          {followUp.lead?.customer_name ?? "Lead"}
        </Link>
        <p className="text-xs text-muted-foreground truncate">{followUp.lead?.company_name} · {followUp.owner?.full_name}</p>
        {followUp.next_action && <p className="text-xs text-muted-foreground mt-0.5">Next: {followUp.next_action}</p>}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <PriorityBadge priority={followUp.priority} />
        <Badge variant="outline" className={FOLLOW_UP_STATUS_STYLES[status].className}>{FOLLOW_UP_STATUS_STYLES[status].label}</Badge>
      </div>

      <div className="text-xs text-muted-foreground shrink-0 sm:w-32 text-right">
        {formatDateTime(followUp.scheduled_at)}
      </div>

      {showComplete && followUp.status === "scheduled" && (
        <div className="shrink-0 flex items-center gap-1.5">
          {followUp.lead?.phone && (
            <Button
              size="icon-sm"
              variant="outline"
              title="Call"
              render={<a href={`tel:${followUp.lead.phone}`} />}
            >
              <Phone className="h-3.5 w-3.5" />
            </Button>
          )}
          <CompleteFollowUpDialog followUpId={followUp.id} />
        </div>
      )}
    </div>
  );
}
