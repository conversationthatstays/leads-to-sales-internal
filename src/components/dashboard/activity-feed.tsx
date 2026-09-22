import Link from "next/link";
import type { RecentActivityItem } from "@/lib/data/dashboard";
import { formatRelativeTime } from "@/lib/format";
import {
  Phone, Mail, Users2, RefreshCw, FileText, StickyNote, CheckCircle2, Trophy, XCircle, Sparkles, MessageCircle,
} from "lucide-react";

const ICONS: Record<string, typeof Phone> = {
  call: Phone,
  email: Mail,
  meeting: Users2,
  whatsapp: MessageCircle,
  status_change: RefreshCw,
  quotation_sent: FileText,
  note_added: StickyNote,
  task_completed: CheckCircle2,
  lead_reassigned: RefreshCw,
  deal_won: Trophy,
  deal_lost: XCircle,
  lead_created: Sparkles,
};

export function ActivityFeed({ items }: { items: RecentActivityItem[] }) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No activity yet. Actions on leads will show up here.</p>;
  }

  return (
    <div className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.type] ?? StickyNote;
        return (
          <Link
            key={item.id}
            href={`/leads/${item.lead_id}`}
            className="flex items-start gap-3 rounded-lg px-2 py-2.5 -mx-2 hover:bg-secondary/60 transition-colors"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm truncate">{item.summary}</p>
              <p className="text-xs text-muted-foreground">
                {item.actor_name ?? "System"} · {formatRelativeTime(item.created_at)}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
