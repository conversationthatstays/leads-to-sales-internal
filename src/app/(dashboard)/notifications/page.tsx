import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/current-user";
import { EmptyState } from "@/components/shared/empty-state";
import { NOTIFICATION_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { Bell } from "lucide-react";
import Link from "next/link";
import type { AppNotification } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { userId } = await getCurrentProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  const notifications = (data as AppNotification[]) ?? [];

  return (
    <div className="mx-auto max-w-[900px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Everything that needed your attention, in one place.</p>
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You'll see lead assignments, overdue follow-ups and deal updates here." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Link
              key={n.id}
              href={n.link ?? "#"}
              className={`flex items-start justify-between gap-3 rounded-xl border border-border p-3.5 hover:bg-secondary/50 transition-colors ${!n.is_read ? "bg-accent/30" : "bg-card"}`}
            >
              <div>
                <p className="text-sm font-medium">{n.title || NOTIFICATION_LABELS[n.type]}</p>
                {n.body && <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>}
              </div>
              <span className="text-xs text-muted-foreground shrink-0">{formatDateTime(n.created_at)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
