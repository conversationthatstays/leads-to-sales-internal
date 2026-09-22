import { getOpportunities } from "@/lib/data/opportunities";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatDate, formatInrCompact } from "@/lib/format";
import { Target } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function OpportunitiesPage() {
  const opportunities = await getOpportunities();

  const totalValue = opportunities.reduce((sum, o) => sum + (o.expected_value ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Opportunities</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {opportunities.length} open opportunities · {formatInrCompact(totalValue)} total value
          </p>
        </div>
      </div>

      {opportunities.length === 0 ? (
        <EmptyState icon={Target} title="No opportunities in this stage" description="Qualify a lead and convert it to an opportunity to see it here." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((o) => (
            <Link key={o.id} href={o.lead_id ? `/leads/${o.lead_id}` : "#"}>
              <Card className="h-full hover:shadow-md hover:-translate-y-0.5 transition-all card-elevated">
                <CardContent className="pt-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-sm leading-snug">{o.deal_name}</p>
                    <Badge variant="outline" style={{ borderColor: o.stage?.color, color: o.stage?.color }}>{o.stage?.label ?? "—"}</Badge>
                  </div>
                  <p className="text-xl font-semibold mt-3 tabular-nums">{formatInrCompact(o.expected_value)}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Progress value={o.probability} className="h-1.5" />
                    <span className="text-xs text-muted-foreground tabular-nums">{o.probability}%</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{o.salesperson?.full_name ?? "Unassigned"}</span>
                    <span>Close {formatDate(o.expected_closing_date)}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
