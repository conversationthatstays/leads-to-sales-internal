"use client";

import { useState, useTransition } from "react";
import type { AppRole, Profile } from "@/types/database";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  updateUserRole, toggleUserActive, updateUserManager, inviteUserAction, reassignUserLeads,
} from "@/lib/actions/settings";
import { initials } from "@/lib/format";
import { toast } from "sonner";
import { UserPlus, ArrowRightLeft, Shield, UserCheck, Briefcase, Mail } from "lucide-react";

export function UsersTable({ users }: { users: Profile[] }) {
  const [isPending, startTransition] = useTransition();

  // Invite state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<AppRole>("sales_executive");
  const [inviteManagerId, setInviteManagerId] = useState<string>("none");

  // Reassign state
  const [reassignOpen, setReassignOpen] = useState(false);
  const [sourceUser, setSourceUser] = useState<Profile | null>(null);
  const [targetUserId, setTargetUserId] = useState<string>("");

  const managers = users.filter((u) => u.role === "sales_manager" || u.role === "admin");

  function handleRoleChange(userId: string, role: string | null) {
    if (!role) return;
    startTransition(async () => {
      const result = await updateUserRole(userId, role);
      if (result.error) toast.error(result.error);
      else toast.success("Role updated");
    });
  }

  function handleManagerChange(userId: string, managerId: string | null) {
    startTransition(async () => {
      const finalManager = managerId === "none" ? null : managerId;
      const result = await updateUserManager(userId, finalManager);
      if (result.error) toast.error(result.error);
      else toast.success("Manager updated");
    });
  }

  function handleActiveToggle(userId: string, value: boolean) {
    startTransition(async () => {
      const result = await toggleUserActive(userId, value);
      if (result.error) toast.error(result.error);
      else toast.success(value ? "User activated" : "User deactivated");
    });
  }

  async function handleInviteSubmit(formData: FormData) {
    const fullName = String(formData.get("full_name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const managerId = inviteRole === "sales_executive" && inviteManagerId !== "none" ? inviteManagerId : null;

    const password = String(formData.get("password") ?? "").trim() || "Welcome@123";

    if (!fullName || !email) {
      toast.error("Please provide both name and email");
      return;
    }

    startTransition(async () => {
      const result = await inviteUserAction({
        full_name: fullName,
        email,
        role: inviteRole,
        manager_id: managerId,
        password,
      });

      if (result.error) {
        toast.error(result.error);
      } else {
        const emailRes = (result as { emailResult?: { success: boolean; provider: string; error?: string } }).emailResult;
        if (emailRes?.provider === "resend" && emailRes.success) {
          toast.success(`User added & Welcome email sent!`, {
            description: `Live email delivered to ${email} via Resend.`,
            duration: 6000,
          });
        } else if (emailRes?.provider === "smtp" && emailRes.success) {
          toast.success(`User added & Welcome email sent!`, {
            description: `Live email delivered to ${email} via SMTP.`,
            duration: 6000,
          });
        } else if (emailRes?.error) {
          toast.warning(`User created, but email could not be sent:`, {
            description: `${emailRes.error}`,
            duration: 10000,
          });
        } else if (emailRes?.provider === "console") {
          toast.info(`User added: ${fullName}`, {
            description: `Account created. RESEND_API_KEY was not active in this deployment. Please click "Redeploy" in Vercel to activate newly added keys.`,
            duration: 8000,
          });
        } else {
          toast.success(`User added: ${fullName} (${email})`, {
            description: `Account created successfully.`,
            duration: 6000,
          });
        }
        setInviteOpen(false);
      }
    });

  }

  async function handleReassignSubmit() {
    if (!sourceUser || !targetUserId) {
      toast.error("Please select a target user");
      return;
    }

    startTransition(async () => {
      const result = await reassignUserLeads(sourceUser.id, targetUserId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`Reassigned ${result.count ?? 0} leads successfully`);
        setReassignOpen(false);
        setSourceUser(null);
        setTargetUserId("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-1">
        <p className="text-xs text-muted-foreground">
          {users.length} registered team members. Sales executives are scoped to their assigned manager.
        </p>

        <Button size="sm" onClick={() => setInviteOpen(true)} className="gap-1.5 h-8 text-xs shadow-xs">
          <UserPlus className="h-3.5 w-3.5" />
          Invite Team Member
        </Button>

        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Invite Team Member</DialogTitle>
            </DialogHeader>
            <form action={handleInviteSubmit} className="space-y-3.5 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="invite-name">Full name</Label>
                <Input id="invite-name" name="full_name" placeholder="Vikram Patel" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-email">Corporate Email</Label>
                <Input id="invite-email" name="email" type="email" placeholder="vikram@company.com" required />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="invite-password">Initial Temporary Password</Label>
                  <span className="text-[11px] text-muted-foreground">Default: Welcome@123</span>
                </div>
                <Input
                  id="invite-password"
                  name="password"
                  type="text"
                  placeholder="Welcome@123"
                  defaultValue="Welcome@123"
                  minLength={6}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select value={inviteRole} onValueChange={(v) => v && setInviteRole(v as AppRole)}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sales_executive">Sales Executive</SelectItem>
                      <SelectItem value="sales_manager">Sales Manager</SelectItem>
                      <SelectItem value="admin">Administrator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {inviteRole === "sales_executive" && (
                  <div className="space-y-1.5">
                    <Label>Reports To (Manager)</Label>
                    <Select value={inviteManagerId} onValueChange={(v) => setInviteManagerId(v ?? "none")}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="Select manager" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Manager</SelectItem>
                        {managers.map((m) => (
                          <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 flex items-start gap-2 text-xs text-muted-foreground">
                <Mail className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  An official welcome email with login instructions, workspace link, and assigned profile will be dispatched automatically to this address.
                </span>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isPending} className="gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {isPending ? "Adding & Sending Mail…" : "Add Member & Send Mail"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {users.map((u) => {
          const isExec = u.role === "sales_executive";
          return (
            <div
              key={u.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-3.5 bg-card/60 hover:bg-card transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback className="text-xs font-semibold">{initials(u.full_name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{u.full_name}</p>
                    {u.role === "admin" && <Shield className="h-3.5 w-3.5 text-primary" />}
                    {u.role === "sales_manager" && <Briefcase className="h-3.5 w-3.5 text-amber-500" />}
                    {u.role === "sales_executive" && <UserCheck className="h-3.5 w-3.5 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
                {isExec && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground hidden lg:inline">Manager:</span>
                    <Select
                      value={u.manager_id ?? "none"}
                      onValueChange={(v) => handleManagerChange(u.id, v)}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue placeholder="No Manager" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Manager</SelectItem>
                        {managers
                          .filter((m) => m.id !== u.id)
                          .map((m) => (
                            <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Select value={u.role} onValueChange={(v) => handleRoleChange(u.id, v)}>
                  <SelectTrigger className="w-36 h-8 text-xs font-medium"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="sales_manager">Sales Manager</SelectItem>
                    <SelectItem value="sales_executive">Sales Executive</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  title="Reassign leads to another user"
                  onClick={() => {
                    setSourceUser(u);
                    setTargetUserId("");
                    setReassignOpen(true);
                  }}
                >
                  <ArrowRightLeft className="h-3.5 w-3.5 sm:mr-1" />
                  <span className="hidden sm:inline">Reassign</span>
                </Button>

                <div className="flex items-center gap-2 pl-1 border-l border-border/60">
                  <span className="text-[11px] text-muted-foreground">Active</span>
                  <Switch checked={u.is_active} onCheckedChange={(v) => handleActiveToggle(u.id, v)} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reassign Dialog */}
      <Dialog open={reassignOpen} onOpenChange={setReassignOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Leads</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Transfer all active leads assigned to <strong>{sourceUser?.full_name}</strong> to another team member.
            </p>
            <div className="space-y-1.5">
              <Label>Reassign to</Label>
              <Select value={targetUserId} onValueChange={(v) => setTargetUserId(v ?? "")}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select recipient team member" /></SelectTrigger>
                <SelectContent>
                  {users
                    .filter((u) => u.id !== sourceUser?.id && u.is_active)
                    .map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.full_name} ({u.role.replace("_", " ")})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="pt-3">
            <Button variant="outline" onClick={() => setReassignOpen(false)}>Cancel</Button>
            <Button
              disabled={!targetUserId || isPending}
              onClick={handleReassignSubmit}
            >
              {isPending ? "Transferring…" : "Confirm Reassignment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
