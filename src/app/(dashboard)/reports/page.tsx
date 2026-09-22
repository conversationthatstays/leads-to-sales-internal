import {
  getLeadsBySource, getLeadsByStage, getWonVsLost, getLostReasons, getSalesCycleAndDealSize,
} from "@/lib/data/reports";
import { getRevenueTrend } from "@/lib/data/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChartCard } from "@/components/reports/bar-chart-card";
import { FunnelMetrics } from "@/components/reports/funnel-metrics";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { formatInrCompact } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [bySource, byStage, wonVsLost, lostReasons, cycle, revenue] = await Promise.all([
    getLeadsBySource(),
    getLeadsByStage(),
    getWonVsLost(),
    getLostReasons(),
    getSalesCycleAndDealSize(),
    getRevenueTrend(),
  ]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports &amp; Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Click a bar to drill down into the underlying leads.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard label="Avg Deal Size" value={formatInrCompact(cycle.avgDealSize)} />
        <SummaryCard label="Avg Sales Cycle" value={`${cycle.avgSalesCycleDays} days`} />
        <SummaryCard label="Deals Won" value={String(wonVsLost.find((w) => w.name === "Won")?.value ?? 0)} />
        <SummaryCard label="Deals Lost" value={String(wonVsLost.find((w) => w.name === "Lost")?.value ?? 0)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="card-elevated">
          <CardHeader><CardTitle className="text-base">Pipeline Conversion Funnel</CardTitle></CardHeader>
          <CardContent><FunnelMetrics stages={byStage} /></CardContent>
        </Card>

        <Card className="card-elevated">
          <CardHeader><CardTitle className="text-base">Revenue Trend</CardTitle></CardHeader>
          <CardContent><RevenueChart data={revenue} /></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BarChartCard title="Leads by Source" data={bySource.map((s) => ({ name: s.name, count: s.count }))} />
        <BarChartCard
          title="Lost Reasons"
          data={lostReasons.map((r) => ({ name: r.reason, count: r.count }))}
        />
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="card-elevated">
      <CardContent className="pt-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold mt-1 tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
