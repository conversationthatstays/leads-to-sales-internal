import { getDashboardKpis, getFunnelData, getRevenueTrend, getRecentActivity } from "@/lib/data/dashboard";
import { getOverdueFollowUps } from "@/lib/data/followups";
import { getCurrentProfile } from "@/lib/data/current-user";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { SalesFunnelSection } from "@/components/dashboard/sales-funnel-section";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatInrCompact } from "@/lib/format";
import {
  Users, Sparkles, Target, TrendingUp, Trophy, Percent, AlarmClock, CircleDollarSign,
} from "lucide-react";
import Link from "next/link";
import { PRIORITY_STYLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { profile } = await getCurrentProfile();
  const [kpis, funnel, revenueTrend, activity, overdue] = await Promise.all([
    getDashboardKpis(),
    getFunnelData(),
    getRevenueTrend(),
    getRecentActivity(8),
    getOverdueFollowUps(5),
  ]);

  const firstName = (profile?.full_name ?? "there").split(" ")[0];

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Good to see you, {firstName}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Here&apos;s what needs your attention today.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Leads" value={kpis.totalLeads} format={(n) => Math.round(n).toLocaleString("en-IN")} icon={Users} delay={0} hint={`+${kpis.newLeadsToday} new today`} />
        <KpiCard label="Qualified Leads" value={kpis.qualifiedLeads} format={(n) => Math.round(n).toLocaleString("en-IN")} icon={Sparkles} tone="default" delay={0.03} />
        <KpiCard label="Active Opportunities" value={kpis.activeOpportunities} format={(n) => Math.round(n).toLocaleString("en-IN")} icon={Target} delay={0.06} />
        <KpiCard label="Pipeline Value" value={kpis.pipelineValue} format={(n) => formatInrCompact(n)} icon={TrendingUp} delay={0.09} />
        <KpiCard label="Won Revenue" value={kpis.wonRevenue} format={(n) => formatInrCompact(n)} icon={Trophy} tone="success" delay={0.12} />
        <KpiCard label="Conversion Rate" value={kpis.conversionRate} format={(n) => `${n.toFixed(1)}%`} icon={Percent} delay={0.15} />
        <KpiCard label="Follow-ups Today" value={kpis.followUpsToday} format={(n) => Math.round(n).toLocaleString("en-IN")} icon={CircleDollarSign} delay={0.18} />
        <KpiCard label="Overdue Follow-ups" value={kpis.overdueFollowUps} format={(n) => Math.round(n).toLocaleString("en-IN")} icon={AlarmClock} tone={kpis.overdueFollowUps > 0 ? "danger" : "default"} delay={0.21} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-3 card-elevated">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Sales Funnel</CardTitle>
            <span className="text-xs text-muted-foreground">Live from pipeline</span>
          </CardHeader>
          <CardContent>
            <SalesFunnelSection stages={funnel} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2 card-elevated">
          <CardHeader>
            <CardTitle className="text-base">Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart data={revenueTrend} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-2 card-elevated">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Overdue Follow-ups</CardTitle>
            <Link href="/follow-ups" className="text-xs text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent className="space-y-1">
            {overdue.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">Nothing overdue. Great work!</p>
            )}
            {overdue.map((f) => (
              <Link
                key={f.id}
                href={`/leads/${f.lead_id}`}
                className="flex items-center justify-between rounded-lg px-2 py-2.5 -mx-2 hover:bg-secondary/60 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{f.lead?.customer_name ?? "Lead"}</p>
                  <p className="text-xs text-muted-foreground truncate">{f.lead?.company_name}</p>
                </div>
                <Badge variant="outline" className={PRIORITY_STYLES[f.priority].className}>
                  {PRIORITY_STYLES[f.priority].label}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-3 card-elevated">
          <CardHeader>
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityFeed items={activity} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
