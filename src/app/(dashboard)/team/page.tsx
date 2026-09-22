import { getSalespersonPerformance } from "@/lib/data/reports";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatInrCompact, initials } from "@/lib/format";
import { EmptyState } from "@/components/shared/empty-state";
import { UsersRound } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const performance = await getSalespersonPerformance();

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Team Performance</h1>
        <p className="text-sm text-muted-foreground mt-0.5">A clear read on how the team is doing — no leaderboard pressure, just the numbers.</p>
      </div>

      {performance.length === 0 ? (
        <EmptyState icon={UsersRound} title="No sales executives yet" description="Invite team members to see performance here." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {performance.map((p) => (
            <Card key={p.id} className="card-elevated">
              <CardContent className="pt-5">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10"><AvatarFallback>{initials(p.name)}</AvatarFallback></Avatar>
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.leadsAssigned} leads assigned</p>
                  </div>
                  {p.overdueFollowUps > 0 && (
                    <span className="ml-auto text-xs text-danger font-medium">{p.overdueFollowUps} overdue</span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  <Metric label="Follow-ups" value={p.followUpsCompleted} />
                  <Metric label="Opportunities" value={p.opportunities} />
                  <Metric label="Won" value={p.dealsWon} />
                  <Metric label="Conv. Rate" value={`${p.conversionRate}%`} />
                </div>

                <div className="mt-4 flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2.5">
                  <span className="text-xs text-muted-foreground">Revenue generated</span>
                  <span className="font-semibold tabular-nums">{formatInrCompact(p.revenue)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-base font-semibold tabular-nums">{value}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}
