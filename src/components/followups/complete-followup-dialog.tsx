"use client";

import { useState, useTransition } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { completeFollowUp } from "@/lib/actions/leads";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";

export function CompleteFollowUpDialog({ followUpId }: { followUpId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      await completeFollowUp(
        followUpId,
        String(formData.get("result") ?? ""),
        String(formData.get("notes") ?? ""),
        String(formData.get("next_date") ?? "") || undefined
      );
      toast.success("Follow-up marked complete");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setOpen(true)}>
        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
      </Button>
      <DialogContent>
        <DialogHeader><DialogTitle>Complete follow-up</DialogTitle></DialogHeader>
        <form action={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Interaction result</Label>
            <Input name="result" required placeholder="e.g. Spoke to decision maker, positive" />
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea name="notes" rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>Next follow-up date (optional)</Label>
            <Input name="next_date" type="datetime-local" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Mark complete"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
