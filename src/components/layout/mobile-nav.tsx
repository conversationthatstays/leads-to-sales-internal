"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, Kanban, PhoneCall, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { NAV_ITEMS } from "@/lib/constants";
import {
  Target, FileText, Building2, ListChecks, BarChart3, UsersRound, Bell, Settings, TrendingUp, XCircle,
} from "lucide-react";
import { useState } from "react";

const ICONS = {
  LayoutDashboard, Users, Kanban, PhoneCall, Target, FileText,
  Building2, ListChecks, BarChart3, UsersRound, Bell, Settings, XCircle,
} as const;

const PRIMARY = ["/dashboard", "/leads", "/pipeline", "/follow-ups"] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const primaryItems = NAV_ITEMS.filter((i) => (PRIMARY as readonly string[]).includes(i.href));

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 glass-surface pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-14">
        {primaryItems.map((item) => {
          const Icon = ICONS[item.icon as keyof typeof ICONS];
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={<button className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-muted-foreground" />}
          >
            <Menu className="h-5 w-5" />
            More
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[70vh]">
            <SheetTitle className="flex items-center gap-2 px-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <TrendingUp className="h-4 w-4" />
              </div>
              Pipeline OS
            </SheetTitle>
            <div className="mt-4 grid grid-cols-3 gap-2 px-1">
              {NAV_ITEMS.map((item) => {
                const Icon = ICONS[item.icon as keyof typeof ICONS];
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/50 py-4 text-xs font-medium"
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
