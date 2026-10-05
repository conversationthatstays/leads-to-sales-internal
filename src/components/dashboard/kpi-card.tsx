"use client";

import Link from "next/link";
import { AnimatedCounter } from "@/components/dashboard/animated-counter";
import { Card3D } from "@/components/3d/card-3d";
import {
  Users, Sparkles, Target, TrendingUp, Trophy, Percent, AlarmClock, CircleDollarSign,
  ArrowUpRight, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatInrCompact } from "@/lib/format";

const ICONS: Record<string, LucideIcon> = {
  users: Users,
  sparkles: Sparkles,
  target: Target,
  trending: TrendingUp,
  trophy: Trophy,
  percent: Percent,
  alarm: AlarmClock,
  dollar: CircleDollarSign,
};

const HREF_MAP: Record<string, string> = {
  users: "/leads",
  sparkles: "/leads?stage=qualified",
  target: "/opportunities",
  trending: "/pipeline",
  trophy: "/reports",
  percent: "/reports",
  dollar: "/follow-ups",
  alarm: "/follow-ups",
};

export type KpiFormatType = "number" | "currency" | "percent";

export function KpiCard({
  label,
  value,
  formatType = "number",
  iconName = "target",
  tone = "default",
  hint,
  delay = 0,
}: {
  label: string;
  value: number;
  formatType?: KpiFormatType;
  iconName?: string;
  tone?: "default" | "success" | "warning" | "danger";
  hint?: string;
  delay?: number;
}) {
  const Icon = ICONS[iconName] || Target;
  const href = HREF_MAP[iconName] || "/dashboard";

  const toneClasses = {
    default: "bg-primary/10 text-primary border-primary/20 shadow-primary/10",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 shadow-emerald-500/10",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 shadow-amber-500/10",
    danger: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 shadow-rose-500/10",
  }[tone];

  const formatFn = (n: number) => {
    if (formatType === "currency") return formatInrCompact(n);
    if (formatType === "percent") return `${n.toFixed(1)}%`;
    return Math.round(n).toLocaleString("en-IN");
  };

  return (
    <Card3D intensity={14} className="group h-full">
      <Link href={href} className="block h-full">
        <div
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-full rounded-2xl border border-border/80 bg-card/90 p-5 shadow-sm backdrop-blur-md transition-all duration-300 group-hover:border-primary/50 group-hover:shadow-xl group-hover:shadow-primary/5 dark:bg-card/75 dark:border-border/60"
        >
          {/* Header row */}
          <div
            className="flex items-start justify-between gap-2"
            style={{ transform: "translateZ(18px)" }}
          >
            <span className="text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
              {label}
            </span>

            <div className="flex items-center gap-1.5">
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all duration-200 -translate-x-1 translate-y-1 group-hover:opacity-80 group-hover:translate-x-0 group-hover:translate-y-0 text-muted-foreground group-hover:text-primary" />
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-3",
                  toneClasses
                )}
                style={{ transform: "translateZ(26px)" }}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Value display */}
          <div
            className="mt-3 flex items-baseline gap-2"
            style={{ transform: "translateZ(28px)" }}
          >
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground transition-transform duration-200 group-hover:scale-[1.02]">
              <AnimatedCounter value={value} format={formatFn} />
            </p>
          </div>

          {/* Hint / Subtitle */}
          {hint && (
            <p
              className="mt-1.5 text-xs text-muted-foreground transition-colors group-hover:text-foreground/80"
              style={{ transform: "translateZ(14px)" }}
            >
              {hint}
            </p>
          )}

          {/* Glowing bottom accent line */}
          <div className="absolute bottom-0 left-4 right-4 h-0.5 scale-x-0 rounded-full bg-gradient-to-r from-primary/40 via-primary to-primary/40 transition-transform duration-300 ease-out group-hover:scale-x-100" />
        </div>
      </Link>
    </Card3D>
  );
}
