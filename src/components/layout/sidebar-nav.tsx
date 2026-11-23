"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/constants";
import {
  LayoutDashboard, Users, Kanban, PhoneCall, Target, FileText,
  Building2, ListChecks, BarChart3, UsersRound, Bell, Settings,
  ChevronsLeft, TrendingUp, XCircle,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebarStore } from "@/hooks/use-sidebar-store";

const ICONS = {
  LayoutDashboard, Users, Kanban, PhoneCall, Target, FileText,
  Building2, ListChecks, BarChart3, UsersRound, Bell, Settings, XCircle,
} as const;

export function SidebarNav({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebarStore();

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out",
        collapsed ? "w-[68px]" : "w-60"
      )}
    >
      <div className={cn("flex items-center gap-2 h-16 px-4 shrink-0", collapsed && "justify-center px-0")}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
          <TrendingUp className="h-4.5 w-4.5" />
        </div>
        {!collapsed && <span className="font-semibold tracking-tight text-sidebar-foreground">Pipeline OS</span>}
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin px-2.5 py-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon as keyof typeof ICONS];
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const showBadge = item.href === "/notifications" && unreadCount > 0;

          const link = (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {showBadge && (
                <span
                  className={cn(
                    "flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-danger-foreground",
                    collapsed ? "absolute -top-0.5 -right-0.5" : "ml-auto"
                  )}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger render={link} />
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }
          return link;
        })}
      </nav>

      <div className="p-2.5 border-t border-sidebar-border">
        <button
          onClick={toggle}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors",
            collapsed && "justify-center px-0"
          )}
        >
          <ChevronsLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
