"use client";

import { useState, useTransition } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/lib/actions/settings";
import { toast } from "sonner";

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [name, setName] = useState(fullName);
  const [ph, setPh] = useState(phone);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await updateProfile({ full_name: name, phone: ph });
      if (result.error) toast.error(result.error);
      else toast.success("Profile updated");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div className="space-y-1.5">
        <Label>Full name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Email</Label>
        <Input value={email} disabled />
      </div>
      <div className="space-y-1.5">
        <Label>Phone</Label>
        <Input value={ph} onChange={(e) => setPh(e.target.value)} />
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
    </form>
  );
}
