"use client";

import { useTransition } from "react";
import type { Profile } from "@/types/database";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { updateUserRole, toggleUserActive } from "@/lib/actions/settings";
import { initials } from "@/lib/format";
import { toast } from "sonner";

export function UsersTable({ users }: { users: Profile[] }) {
  const [, startTransition] = useTransition();

  function handleRoleChange(userId: string, role: string | null) {
    if (!role) return;
    startTransition(async () => {
      const result = await updateUserRole(userId, role);
      if (result.error) toast.error(result.error);
      else toast.success("Role updated");
    });
  }

  function handleActiveToggle(userId: string, value: boolean) {
    startTransition(async () => {
      const result = await toggleUserActive(userId, value);
      if (result.error) toast.error(result.error);
      else toast.success(value ? "User activated" : "User deactivated");
    });
  }

  return (
    <div className="space-y-2">
      {users.map((u) => (
        <div key={u.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
          <Avatar className="h-9 w-9"><AvatarFallback>{initials(u.full_name)}</AvatarFallback></Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{u.full_name}</p>
            <p className="text-xs text-muted-foreground truncate">{u.email}</p>
          </div>
          <Select value={u.role} onValueChange={(v) => handleRoleChange(u.id, v)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="sales_manager">Sales Manager</SelectItem>
              <SelectItem value="sales_executive">Sales Executive</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Active</span>
            <Switch checked={u.is_active} onCheckedChange={(v) => handleActiveToggle(u.id, v)} />
          </div>
        </div>
      ))}
    </div>
  );
}
