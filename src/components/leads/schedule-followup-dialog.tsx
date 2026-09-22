"use client";

import { useState, useTransition } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { scheduleFollowUp } from "@/lib/actions/leads";
import { toast } from "sonner";
import { CalendarClock } from "lucide-react";
import type { LeadPriority } from "@/types/database";

export function ScheduleFollowUpDialog({
  leadId, ownerId, defaultPriority = "medium", trigger,
}: { leadId: string; ownerId: string; defaultPriority?: LeadPriority; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await scheduleFollowUp({
        lead_id: leadId,
        owner_id: ownerId,
        method: String(formData.get("method") ?? "call"),
        scheduled_at: new Date(String(formData.get("scheduled_at"))).toISOString(),
        next_action: String(formData.get("next_action") ?? "") || undefined,
        priority: (String(formData.get("priority") ?? defaultPriority)) as LeadPriority,
      });
      if (result.error) toast.error(result.error);
      else {
        toast.success("Follow-up scheduled");
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <span onClick={() => setOpen(true)}>{trigger}</span>
      ) : (
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setOpen(true)}>
          <CalendarClock className="h-3.5 w-3.5" /> Schedule follow-up
        </Button>
      )}
      <DialogContent>
        <DialogHeader><DialogTitle>Schedule follow-up</DialogTitle></DialogHeader>
        <form action={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select name="method" defaultValue="call">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="call">Call</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="meeting">Meeting</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select name="priority" defaultValue={defaultPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Date &amp; time</Label>
            <Input name="scheduled_at" type="datetime-local" required />
          </div>
          <div className="space-y-1.5">
            <Label>Next action</Label>
            <Input name="next_action" placeholder="e.g. Discuss final pricing" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Schedule"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
