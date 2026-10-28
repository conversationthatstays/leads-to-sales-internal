"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { formatInrCompact } from "@/lib/format";
import { TrendingUp } from "lucide-react";

export function RevenueChart({ data }: { data: { month: string; revenue: number }[] }) {
  const hasRevenue = data.some((d) => d.revenue > 0);

  if (!hasRevenue) {
    return (
      <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-border/70 p-6 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/80 text-muted-foreground mb-2">
          <TrendingUp className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-foreground">No sales data available yet</p>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">
          Create your first lead to start tracking performance.
        </p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 8" />
        <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} stroke="var(--muted-foreground)" />
        <YAxis
          axisLine={false}
          tickLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
          tickFormatter={(v) => formatInrCompact(v)}
          width={56}
        />
        <Tooltip
          formatter={(v) => [formatInrCompact(Number(v)), "Revenue"]}
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 10,
            fontSize: 12,
            color: "var(--card-foreground)",
          }}
        />
        <Area type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#revenueFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
