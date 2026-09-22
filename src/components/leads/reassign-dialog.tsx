"use client";

import { useState, useTransition } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { reassignLead } from "@/lib/actions/leads";
import { toast } from "sonner";
import type { Profile } from "@/types/database";
import { UserCog } from "lucide-react";

export function ReassignDialog({ leadId, profiles }: { leadId: string; profiles: Profile[] }) {
  const [open, setOpen] = useState(false);
  const [assignee, setAssignee] = useState<string>("");
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit() {
    if (!assignee) return;
    startTransition(async () => {
      await reassignLead(leadId, assignee, reason || undefined);
      toast.success("Lead reassigned");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
        <UserCog className="h-3.5 w-3.5" /> Reassign
      </Button>
      <DialogContent>
        <DialogHeader><DialogTitle>Reassign lead</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>New owner</Label>
            <Select value={assignee} onValueChange={(v) => setAssignee(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select salesperson" /></SelectTrigger>
              <SelectContent>
                {profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Reason (optional)</Label>
            <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={pending || !assignee}>{pending ? "Saving…" : "Reassign"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
