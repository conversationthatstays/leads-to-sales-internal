"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export function SimpleListManager({
  items, onAdd, placeholder,
}: { items: { id: string; label: string }[]; onAdd: (name: string) => Promise<{ error?: string; success?: boolean }>; placeholder: string }) {
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();

  function handleAdd() {
    if (!value.trim()) return;
    startTransition(async () => {
      const result = await onAdd(value.trim());
      if (result.error) toast.error(result.error);
      else {
        toast.success("Added");
        setValue("");
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {items.map((i) => <Badge key={i.id} variant="secondary">{i.label}</Badge>)}
      </div>
      <div className="flex gap-2 max-w-sm">
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} onKeyDown={(e) => e.key === "Enter" && handleAdd()} />
        <Button variant="outline" size="icon" onClick={handleAdd} disabled={pending}><Plus className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}
