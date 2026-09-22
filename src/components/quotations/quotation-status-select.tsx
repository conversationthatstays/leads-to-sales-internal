"use client";

import { useTransition } from "react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { updateQuotationStatus } from "@/lib/actions/quotations";
import { toast } from "sonner";
import type { QuotationStatus } from "@/types/database";

const STATUSES: QuotationStatus[] = ["draft", "sent", "viewed", "accepted", "rejected", "expired"];

export function QuotationStatusSelect({ id, status }: { id: string; status: QuotationStatus }) {
  const [pending, startTransition] = useTransition();

  function handleChange(value: string | null) {
    if (!value) return;
    startTransition(async () => {
      await updateQuotationStatus(id, value);
      toast.success(`Status updated to ${value}`);
    });
  }

  return (
    <Select value={status} onValueChange={handleChange} disabled={pending}>
      <SelectTrigger className="w-36 print:hidden"><SelectValue /></SelectTrigger>
      <SelectContent>
        {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
