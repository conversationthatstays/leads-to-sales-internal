import type { LeadActivity } from "@/types/database";
import { formatDateTime } from "@/lib/format";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Phone, Mail, Users2, RefreshCw, FileText, StickyNote, CheckCircle2, Trophy, XCircle, Sparkles, MessageCircle, History,
} from "lucide-react";

const ICONS: Record<string, typeof Phone> = {
  call: Phone, email: Mail, meeting: Users2, whatsapp: MessageCircle, status_change: RefreshCw,
  quotation_sent: FileText, note_added: StickyNote, task_completed: CheckCircle2, lead_reassigned: RefreshCw,
  deal_won: Trophy, deal_lost: XCircle, lead_created: Sparkles,
};

export function ActivityTimeline({ activities }: { activities: LeadActivity[] }) {
  if (activities.length === 0) {
    return <EmptyState icon={History} title="No activity yet" description="Calls, emails, and stage changes will appear here." />;
  }

  return (
    <div className="relative pl-5">
      <div className="absolute left-[9px] top-1 bottom-1 w-px bg-border" />
      <div className="space-y-5">
        {activities.map((a) => {
          const Icon = ICONS[a.type] ?? StickyNote;
          return (
            <div key={a.id} className="relative flex gap-3">
              <div className="absolute -left-5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-card border border-border">
                <Icon className="h-2.5 w-2.5 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm">{a.summary}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {a.actor?.full_name ?? "System"} · {formatDateTime(a.created_at)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
