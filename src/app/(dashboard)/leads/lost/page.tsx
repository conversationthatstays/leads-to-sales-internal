import Link from "next/link";
import { getLeads } from "@/lib/data/leads";
import { getLostReasons } from "@/lib/data/reports";
import { lostCategoryLabel } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { formatDate } from "@/lib/format";
import { XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LostLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;

  const [{ leads, total }, reasons] = await Promise.all([
    getLeads({ status: "lost" }, page, 25),
    getLostReasons(),
  ]);

  const category = params.reason;
  const visible = category
    ? leads.filter((l) => lostCategoryLabel(l.lost_category) === category)
    : leads;

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Lost Leads</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {total} lost leads. Review why deals fail so the team can fix the pattern.
        </p>
      </div>

      {reasons.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link href="/leads/lost">
            <Badge variant={category ? "outline" : "secondary"} className="cursor-pointer">All ({total})</Badge>
          </Link>
          {reasons.map((r) => (
            <Link key={r.reason} href={`/leads/lost?reason=${encodeURIComponent(r.reason)}`}>
              <Badge variant={category === r.reason ? "secondary" : "outline"} className="cursor-pointer">
                {r.reason} ({r.count})
              </Badge>
            </Link>
          ))}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Why we lost them</CardTitle></CardHeader>
        <CardContent>
          {visible.length === 0 ? (
            <EmptyState icon={XCircle} title="No lost leads" description="Leads marked as Lost appear here with the reason." />
          ) : (
            <div className="divide-y divide-border/60">
              {visible.map((l) => (
                <div key={l.id} className="py-3 flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <Link href={`/leads/${l.id}`} className="font-medium hover:underline">
                      {l.customer_name}
                    </Link>
                    {l.company_name && <span className="text-muted-foreground"> · {l.company_name}</span>}
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {l.lost_reason ?? "No details recorded"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Owner: {l.assigned_profile?.full_name ?? "Unassigned"}
                      {l.lost_competitor ? ` · Lost to ${l.lost_competitor}` : ""}
                      {l.next_follow_up_at ? ` · Revisit ${formatDate(l.next_follow_up_at)}` : ""}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 self-start">{lostCategoryLabel(l.lost_category)}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <PaginationBar page={page} pageSize={25} total={total} />
    </div>
  );
}
