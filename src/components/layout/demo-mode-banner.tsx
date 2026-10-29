"use client";

import { useTransition } from "react";
import { DEMO_MODE } from "@/lib/demo/mode";
import { switchDemoUserAction, exitDemoAction } from "@/lib/actions/auth";
import { Sparkles, Shield, UserCheck, Briefcase, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

const DEMO_ROLES = [
  { id: "00000000-0000-0000-0000-000000000001", label: "Admin", name: "Demo Admin", icon: Shield },
  { id: "00000000-0000-0000-0000-000000000002", label: "Manager", name: "Meera (Manager)", icon: Briefcase },
  { id: "00000000-0000-0000-0000-000000000003", label: "Executive", name: "Rahul (Executive)", icon: UserCheck },
];

export function DemoModeBanner({
  currentUserId,
  isDemo = true,
}: {
  currentUserId?: string;
  isDemo?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isDemo && !DEMO_MODE) return null;


  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 px-4 py-2 text-xs border-b border-primary/20">
      <div className="flex items-center gap-2 text-primary font-medium">
        <Sparkles className="h-4 w-4 animate-pulse shrink-0" />
        <span>
          <strong className="font-semibold">Interactive Demo Mode:</strong> Full CRM experience with in-memory sample data &amp; real-time actions.
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-muted-foreground mr-1 hidden sm:inline">Switch Role:</span>
        <div className="inline-flex rounded-lg bg-background/80 p-0.5 border border-border shadow-xs">
          {DEMO_ROLES.map((role) => {
            const Icon = role.icon;
            const isActive = (currentUserId || "00000000-0000-0000-0000-000000000001") === role.id;
            return (
              <button
                key={role.id}
                disabled={isPending}
                onClick={() => {
                  if (!isActive) {
                    startTransition(async () => {
                      await switchDemoUserAction(role.id);
                    });
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{role.label}</span>
              </button>
            );
          })}
        </div>

        <form
          action={() => {
            startTransition(async () => {
              await exitDemoAction();
            });
          }}
        >
          <Button variant="ghost" size="sm" type="submit" disabled={isPending} className="h-7 text-xs gap-1 text-muted-foreground hover:text-danger hover:bg-danger/10">
            <LogOut className="h-3 w-3" />
            <span className="hidden sm:inline">Exit Demo</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

