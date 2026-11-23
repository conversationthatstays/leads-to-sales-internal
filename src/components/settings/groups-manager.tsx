"use client";

import { useState, useTransition } from "react";
import type { Profile } from "@/types/database";
import type { GroupWithMembers } from "@/lib/data/groups";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createGroup, deleteGroup, addGroupMember, removeGroupMember } from "@/lib/actions/groups";
import { toast } from "sonner";
import { Plus, X, Trash2 } from "lucide-react";

export function GroupsManager({ groups, users }: { groups: GroupWithMembers[]; users: Profile[] }) {
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ error?: string }>, ok?: string) {
    startTransition(async () => {
      const result = await action();
      if (result.error) toast.error(result.error);
      else if (ok) toast.success(ok);
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Everyone sees only their own leads. People in the same group can also see each other&apos;s leads.
      </p>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createGroup(name), "Group created");
          setName("");
        }}
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New group, e.g. North Region" className="max-w-xs" />
        <Button type="submit" size="sm" disabled={pending || !name.trim()} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Add group
        </Button>
      </form>

      {groups.length === 0 && <p className="text-sm text-muted-foreground">No groups yet.</p>}

      {groups.map((g) => {
        const memberIds = new Set(g.members.map((m) => m.id));
        const candidates = users.filter((u) => !memberIds.has(u.id));
        return (
          <div key={g.id} className="rounded-lg border border-border/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="font-medium text-sm">{g.name} <span className="text-muted-foreground font-normal">({g.members.length})</span></p>
              <Button
                variant="ghost" size="sm" className="h-7 text-danger"
                disabled={pending}
                onClick={() => run(() => deleteGroup(g.id), "Group deleted")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {g.members.map((m) => (
                <Badge key={m.id} variant="secondary" className="gap-1 font-normal">
                  {m.full_name}
                  <button
                    type="button" aria-label={`Remove ${m.full_name}`}
                    onClick={() => run(() => removeGroupMember(g.id, m.id))}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            {candidates.length > 0 && (
              <Select value="" onValueChange={(v) => v && run(() => addGroupMember(g.id, v))}>
                <SelectTrigger className="w-60 h-8 text-xs"><SelectValue placeholder="Add member…" /></SelectTrigger>
                <SelectContent>
                  {candidates.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        );
      })}
    </div>
  );
}
