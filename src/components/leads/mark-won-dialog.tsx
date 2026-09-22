"use client";

import { useTransition } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { markLeadWon } from "@/lib/actions/leads";
import { toast } from "sonner";
import { Trophy } from "lucide-react";

export function MarkWonDialog({
  leadId, wonStageId, open, onOpenChange,
}: { leadId: string; wonStageId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await markLeadWon(
        leadId,
        {
          finalValue: Number(formData.get("finalValue") ?? 0),
          closingDate: String(formData.get("closingDate") ?? new Date().toISOString().slice(0, 10)),
          notes: String(formData.get("notes") ?? "") || undefined,
        },
        wonStageId
      );
      if (result.error) toast.error(result.error);
      else {
        toast.success("Deal marked as Won 🎉");
        onOpenChange(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Trophy className="h-4.5 w-4.5 text-success" /> Mark deal as Won</DialogTitle>
          <DialogDescription>This creates or updates the customer record and revenue ledger.</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Final deal value (₹)</Label>
              <Input name="finalValue" type="number" required min={0} />
            </div>
            <div className="space-y-1.5">
              <Label>Closing date</Label>
              <Input name="closingDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea name="notes" rows={2} placeholder="What sealed the deal?" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={pending} className="bg-success text-success-foreground hover:bg-success/90">
              {pending ? "Saving…" : "Confirm Won"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
