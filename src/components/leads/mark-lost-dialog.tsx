"use client";

import { useState, useTransition } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LOST_CATEGORIES, lostCategoryLabel } from "@/lib/constants";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { markLeadLost } from "@/lib/actions/leads";
import { toast } from "sonner";
import { XCircle } from "lucide-react";

export function MarkLostDialog({
  leadId, lostStageId, open, onOpenChange,
}: { leadId: string; lostStageId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [pending, startTransition] = useTransition();
  const [category, setCategory] = useState<string>("");

  function handleSubmit(formData: FormData) {
    if (!category) {
      toast.error("Pick the main reason this lead was lost");
      return;
    }
    startTransition(async () => {
      const result = await markLeadLost(
        leadId,
        {
          category,
          reason: String(formData.get("reason") ?? "") || lostCategoryLabel(category),
          competitor: String(formData.get("competitor") ?? "") || undefined,
          futureFollowUpDate: String(formData.get("futureFollowUpDate") ?? "") || undefined,
          notes: String(formData.get("notes") ?? "") || undefined,
        },
        lostStageId
      );
      if (result.error) toast.error(result.error);
      else {
        toast.success("Deal marked as Lost");
        onOpenChange(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><XCircle className="h-4.5 w-4.5 text-danger" /> Mark deal as Lost</DialogTitle>
          <DialogDescription>Capture why this deal was lost so the team can learn from it.</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Main reason</Label>
            <Select value={category} onValueChange={(v) => setCategory(v ?? "")}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Why did we lose this lead?" /></SelectTrigger>
              <SelectContent>
                {LOST_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>What happened? (optional)</Label>
            <Input name="reason" placeholder="e.g. Quoted ₹4.2L, they had a ₹3.5L offer" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Competitor (if known)</Label>
              <Input name="competitor" />
            </div>
            <div className="space-y-1.5">
              <Label>Future follow-up date</Label>
              <Input name="futureFollowUpDate" type="date" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea name="notes" rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={pending} variant="destructive">{pending ? "Saving…" : "Confirm Lost"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
