import Link from "next/link";
import { getQuotations } from "@/lib/data/quotations";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QUOTATION_STATUS_STYLES } from "@/lib/constants";
import { formatDate, formatInrFull } from "@/lib/format";
import { FileText, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function QuotationsPage() {
  const quotations = await getQuotations();

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Quotations</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{quotations.length} quotations</p>
        </div>
        <Button render={<Link href="/quotations/new" />} className="gap-1.5">
          <Plus className="h-4 w-4" /> New Quotation
        </Button>
      </div>

      {quotations.length === 0 ? (
        <EmptyState icon={FileText} title="No quotations yet" description="Create your first quotation for a lead or customer." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-left text-xs text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">Quote #</th>
                <th className="px-4 py-2.5 font-medium">Customer</th>
                <th className="px-4 py-2.5 font-medium">Amount</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Validity</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map((q) => (
                <tr key={q.id} className="border-b border-border/70 last:border-0 hover:bg-secondary/40 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/quotations/${q.id}`} className="font-medium text-primary hover:underline">{q.quote_number}</Link>
                  </td>
                  <td className="px-4 py-3">{q.lead?.customer_name ?? q.contact_person ?? "—"}</td>
                  <td className="px-4 py-3 font-medium tabular-nums">{formatInrFull(q.grand_total)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className={QUOTATION_STATUS_STYLES[q.status].className}>{QUOTATION_STATUS_STYLES[q.status].label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(q.validity_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
