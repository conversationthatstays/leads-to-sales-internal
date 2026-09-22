import { notFound } from "next/navigation";
import Link from "next/link";
import { getQuotationById } from "@/lib/data/quotations";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatInrFull } from "@/lib/format";
import { ArrowLeft, TrendingUp } from "lucide-react";
import { QuotationStatusSelect } from "@/components/quotations/quotation-status-select";
import { PrintButton } from "@/components/quotations/print-button";

export const dynamic = "force-dynamic";

export default async function QuotationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quotation = await getQuotationById(id);
  if (!quotation) notFound();

  return (
    <div className="mx-auto max-w-[900px] px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/quotations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to quotations
        </Link>
        <div className="flex items-center gap-2">
          <QuotationStatusSelect id={quotation.id} status={quotation.status} />
          <PrintButton />
        </div>
      </div>

      <Card className="print:border-0 print:shadow-none">
        <CardContent className="pt-6 space-y-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">Pipeline OS Pvt Ltd</p>
                <p className="text-xs text-muted-foreground">contact@pipelineos.in</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold">{quotation.quote_number}</p>
              <p className="text-xs text-muted-foreground">Issued {formatDate(quotation.created_at)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Billed to</p>
              <p className="font-medium mt-1">{quotation.contact_person ?? quotation.lead?.customer_name}</p>
              <p className="text-muted-foreground whitespace-pre-wrap">{quotation.billing_address}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Validity</p>
              <p className="font-medium mt-1">{formatDate(quotation.validity_date)}</p>
              <p className="text-xs text-muted-foreground mt-2 uppercase tracking-wide">Payment terms</p>
              <p className="text-muted-foreground">{quotation.payment_terms}</p>
            </div>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 font-medium">Description</th>
                <th className="py-2 font-medium text-right">Qty</th>
                <th className="py-2 font-medium text-right">Rate</th>
                <th className="py-2 font-medium text-right">Disc %</th>
                <th className="py-2 font-medium text-right">Tax %</th>
                <th className="py-2 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {(quotation.items ?? []).map((item) => (
                <tr key={item.id} className="border-b border-border/60">
                  <td className="py-2.5">{item.description}</td>
                  <td className="py-2.5 text-right tabular-nums">{item.quantity}</td>
                  <td className="py-2.5 text-right tabular-nums">{formatInrFull(item.unit_rate)}</td>
                  <td className="py-2.5 text-right tabular-nums">{item.discount_percent}%</td>
                  <td className="py-2.5 text-right tabular-nums">{item.tax_percent}%</td>
                  <td className="py-2.5 text-right tabular-nums font-medium">{formatInrFull(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="tabular-nums">{formatInrFull(quotation.subtotal)}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>Discount</span><span className="tabular-nums">-{formatInrFull(quotation.discount_total)}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>Tax</span><span className="tabular-nums">{formatInrFull(quotation.tax_total)}</span></div>
              <div className="flex justify-between font-semibold text-base border-t border-border pt-2"><span>Grand Total</span><span className="tabular-nums">{formatInrFull(quotation.grand_total)}</span></div>
            </div>
          </div>

          {quotation.notes && (
            <div className="text-sm text-muted-foreground border-t border-border pt-4">
              <p className="text-xs uppercase tracking-wide mb-1">Notes</p>
              <p className="whitespace-pre-wrap">{quotation.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
