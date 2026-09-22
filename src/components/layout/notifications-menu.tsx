"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { createClient } from "@/lib/supabase/client";
import type { AppNotification } from "@/types/database";
import { NOTIFICATION_LABELS } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const DEMO_MODE_CLIENT =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder");

export function NotificationsMenu({ userId, initial }: { userId: string; initial: AppNotification[] }) {
  const [items, setItems] = useState<AppNotification[]>(initial);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const unread = items.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (DEMO_MODE_CLIENT) return;
    const supabase = createClient();
    const channel = supabase
      .channel("notifications-" + userId)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${userId}` },
        (payload) => setItems((prev) => [payload.new as AppNotification, ...prev].slice(0, 20))
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (DEMO_MODE_CLIENT) return;
    startTransition(async () => {
      const supabase = createClient();
      await supabase.from("notifications").update({ is_read: true }).eq("recipient_id", userId).eq("is_read", false);
    });
  }

  function openNotification(n: AppNotification) {
    setOpen(false);
    if (!n.is_read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      if (!DEMO_MODE_CLIENT) {
        startTransition(async () => {
          const supabase = createClient();
          await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
        });
      }
    }
    if (n.link) router.push(n.link);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="ghost" size="icon" className="h-9 w-9 relative" aria-label="Notifications" />}>
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-danger-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <span className="font-medium text-sm">Notifications</span>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs text-primary hover:underline">
              Mark all read
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto scrollbar-thin">
          {items.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
          )}
          {items.map((n) => (
            <button
              key={n.id}
              onClick={() => openNotification(n)}
              className={cn(
                "flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left text-sm border-b border-border/60 last:border-0 hover:bg-secondary/60 transition-colors",
                !n.is_read && "bg-accent/40"
              )}
            >
              <div className="flex w-full items-center gap-2">
                {!n.is_read && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                <span className="font-medium truncate">{n.title || NOTIFICATION_LABELS[n.type]}</span>
                <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">{formatRelativeTime(n.created_at)}</span>
              </div>
              {n.body && <span className="text-muted-foreground text-xs line-clamp-2">{n.body}</span>}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
