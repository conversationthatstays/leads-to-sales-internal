"use client";

import { useState } from "react";
import Link from "next/link";
import type { FunnelStageData } from "@/lib/data/dashboard";
import { Button } from "@/components/ui/button";
import { formatInrCompact } from "@/lib/format";
import { Layers, BarChart3, ArrowRight, TrendingUp, CheckCircle2 } from "lucide-react";

const DEFAULT_FUNNEL: FunnelStageData[] = [
  { key: "new", label: "New Leads", color: "#64748B", count: 0, value: 0 },
  { key: "contacted", label: "Contacted", color: "#0EA5E9", count: 0, value: 0 },
  { key: "qualified", label: "Qualified", color: "#2563EB", count: 0, value: 0 },
  { key: "meeting", label: "Meeting Scheduled", color: "#7C3AED", count: 0, value: 0 },
  { key: "proposal", label: "Proposal Sent", color: "#F59E0B", count: 0, value: 0 },
  { key: "negotiation", label: "Negotiation", color: "#F97316", count: 0, value: 0 },
  { key: "won", label: "Closed Won", color: "#16A34A", count: 0, value: 0 },
];

export function SalesFunnelSection({ stages }: { stages: FunnelStageData[] }) {
  const [viewMode, setViewMode] = useState<"funnel" | "bars">("funnel");
  const displayStages = stages && stages.length > 0 ? stages : DEFAULT_FUNNEL;

  const totalCount = displayStages.reduce((acc, s) => acc + (s.count || 0), 0);
  const totalValue = displayStages.reduce((acc, s) => acc + (s.value || 0), 0);
  const maxCount = Math.max(1, ...displayStages.map((s) => s.count || 0));
  const wonStage = displayStages.find((s) => s.key === "won") || { count: 0, value: 0 };
  const overallConversion = totalCount > 0 ? ((wonStage.count / totalCount) * 100).toFixed(1) : "0.0";

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
      {/* Header with Title and Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight">Sales Conversion Funnel</h3>
            <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              Live Telemetry
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Stage velocity & conversion drop-off across active opportunities
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-secondary/40 p-1">
          <Button
            variant={viewMode === "funnel" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs gap-1.5 px-2.5 font-medium shadow-sm"
            onClick={() => setViewMode("funnel")}
          >
            <Layers className="h-3.5 w-3.5 text-primary" />
            Funnel View
          </Button>
          <Button
            variant={viewMode === "bars" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs gap-1.5 px-2.5 font-medium shadow-sm"
            onClick={() => setViewMode("bars")}
          >
            <BarChart3 className="h-3.5 w-3.5 text-primary" />
            Pipeline Bars
          </Button>
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === "funnel" ? (
        /* Visual Tapered Funnel */
        <div className="space-y-2 py-1">
          {displayStages.map((stage, idx) => {
            // Taper widths from 100% down to 55%
            const widthPct = Math.max(52, 100 - idx * 7.5);
            const countPct = totalCount > 0 ? ((stage.count / totalCount) * 100).toFixed(0) : "0";

            return (
              <div key={stage.key} className="flex justify-center">
                <Link
                  href={`/leads?stage=${stage.key}`}
                  style={{ width: `${widthPct}%` }}
                  className="group relative flex items-center justify-between rounded-xl border border-border/60 bg-secondary/30 hover:bg-secondary/70 px-4 py-2.5 transition-all duration-150 hover:border-primary/50 hover:shadow-sm"
                >
                  {/* Left: Indicator dot & stage label */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full shadow-xs"
                      style={{ backgroundColor: stage.color || "#3B82F6" }}
                    />
                    <span className="text-xs font-semibold tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
                      {stage.label}
                    </span>
                  </div>

                  {/* Right: Metrics & Value */}
                  <div className="flex items-center gap-3 shrink-0 text-right">
                    <span className="rounded-md bg-background/80 px-2 py-0.5 text-xs font-semibold tabular-nums border border-border/40">
                      {stage.count} {stage.count === 1 ? "deal" : "deals"} ({countPct}%)
                    </span>
                    <span className="text-xs font-bold tabular-nums text-foreground min-w-[70px]">
                      {formatInrCompact(stage.value || 0)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      ) : (
        /* Pipeline Bar Progress View */
        <div className="space-y-3 py-1">
          {displayStages.map((stage) => {
            const barWidth = maxCount > 0 ? Math.max(4, (stage.count / maxCount) * 100) : 4;
            const sharePct = totalCount > 0 ? ((stage.count / totalCount) * 100).toFixed(1) : "0.0";

            return (
              <div key={stage.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: stage.color || "#3B82F6" }}
                    />
                    <span className="font-medium text-foreground">{stage.label}</span>
                    <span className="text-[11px] text-muted-foreground">({sharePct}% share)</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-semibold">{stage.count} deals</span>
                    <span className="font-bold text-foreground">{formatInrCompact(stage.value || 0)}</span>
                  </div>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary/60">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: stage.color || "#3B82F6",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Summary Footer Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-border/60">
        <div className="rounded-lg bg-secondary/30 p-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Active Deals</p>
          <p className="text-sm font-bold tabular-nums mt-0.5">{totalCount}</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Pipeline Value</p>
          <p className="text-sm font-bold tabular-nums mt-0.5">{formatInrCompact(totalValue)}</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Closed Won</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <p className="text-sm font-bold tabular-nums">{wonStage.count}</p>
          </div>
        </div>
        <div className="rounded-lg bg-secondary/30 p-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Win Rate</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <TrendingUp className="h-3.5 w-3.5 text-primary" />
            <p className="text-sm font-bold tabular-nums">{overallConversion}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}

