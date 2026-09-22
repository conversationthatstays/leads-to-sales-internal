"use client";

import { useState, useTransition } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { addLeadNote } from "@/lib/actions/leads";
import type { LeadNote } from "@/types/database";
import { formatRelativeTime, initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { StickyNote } from "lucide-react";

export function LeadNotesPanel({ leadId, notes }: { leadId: string; notes: LeadNote[] }) {
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    if (!body.trim()) return;
    startTransition(async () => {
      await addLeadNote(leadId, body.trim());
      setBody("");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a note about this lead…" rows={2} className="flex-1" />
        <Button onClick={submit} disabled={pending || !body.trim()}>Add</Button>
      </div>

      {notes.length === 0 ? (
        <EmptyState icon={StickyNote} title="No notes yet" description="Notes you add will show up here for the whole team." />
      ) : (
        <div className="space-y-3">
          {notes.map((n) => (
            <div key={n.id} className="flex gap-3">
              <Avatar className="h-7 w-7 mt-0.5"><AvatarFallback className="text-[10px]">{initials(n.actor?.full_name)}</AvatarFallback></Avatar>
              <div className="flex-1 rounded-lg bg-secondary/50 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium">{n.actor?.full_name ?? "Someone"}</span>
                  <span className="text-[11px] text-muted-foreground">{formatRelativeTime(n.created_at)}</span>
                </div>
                <p className="text-sm mt-0.5 whitespace-pre-wrap">{n.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
