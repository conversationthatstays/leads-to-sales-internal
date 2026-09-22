import { notFound } from "next/navigation";
import Link from "next/link";
import { getCustomerById, getCustomerLeads, getCustomerQuotations, getCustomerSales } from "@/lib/data/customers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDate, formatInrCompact, formatInrFull, initials } from "@/lib/format";
import { ArrowLeft, Phone, Mail, MapPin } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FileText, Target, Trophy } from "lucide-react";
import { QUOTATION_STATUS_STYLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [customer, leads, quotations, sales] = await Promise.all([
    getCustomerById(id),
    getCustomerLeads(id),
    getCustomerQuotations(id),
    getCustomerSales(id),
  ]);

  if (!customer) notFound();

  return (
    <div className="mx-auto max-w-[1300px] px-4 sm:px-6 py-6 space-y-5">
      <Link href="/customers" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to customers
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <Avatar className="h-14 w-14"><AvatarFallback className="text-lg">{initials(customer.company_name)}</AvatarFallback></Avatar>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{customer.company_name}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{customer.primary_contact_name} · Account owner: {customer.account_owner?.full_name ?? "Unassigned"}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Revenue" value={formatInrCompact(customer.total_revenue)} />
        <StatCard label="Deals Won" value={String(sales.length)} />
        <StatCard label="Active Opportunities" value={String(leads.filter((l) => l.status === "open").length)} />
        <StatCard label="Quotations" value={String(quotations.length)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader><CardTitle className="text-base">Deal History</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {leads.length === 0 ? (
                <EmptyState icon={Target} title="No deals yet" />
              ) : leads.map((l) => (
                <Link key={l.id} href={`/leads/${l.id}`} className="flex items-center justify-between rounded-lg px-2 py-2.5 -mx-2 hover:bg-secondary/50 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{l.requirement ?? l.lead_code}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(l.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium tabular-nums">{formatInrCompact(l.estimated_deal_value ?? 0)}</span>
                    <Badge variant="outline" style={{ borderColor: l.stage?.color, color: l.stage?.color }}>{l.stage?.label}</Badge>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Sales / Orders</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {sales.length === 0 ? (
                <EmptyState icon={Trophy} title="No orders yet" />
              ) : sales.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg px-2 py-2.5 -mx-2">
                  <p className="text-sm">{formatDate(s.closed_at)}</p>
                  <span className="text-sm font-medium tabular-nums">{formatInrFull(s.amount)}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Quotations</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {quotations.length === 0 ? (
                <EmptyState icon={FileText} title="No quotations yet" />
              ) : quotations.map((q) => (
                <Link key={q.id} href={`/quotations/${q.id}`} className="flex items-center justify-between rounded-lg px-2 py-2.5 -mx-2 hover:bg-secondary/50 transition-colors">
                  <p className="text-sm font-medium">{q.quote_number}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-sm tabular-nums">{formatInrFull(q.grand_total)}</span>
                    <Badge variant="outline" className={QUOTATION_STATUS_STYLES[q.status].className}>{QUOTATION_STATUS_STYLES[q.status].label}</Badge>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="text-base">Contact</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {customer.phone && <div className="flex items-center gap-2.5"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {customer.phone}</div>}
              {customer.email && <div className="flex items-center gap-2.5"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {customer.email}</div>}
              {customer.location && <div className="flex items-center gap-2.5"><MapPin className="h-3.5 w-3.5 text-muted-foreground" /> {customer.location}</div>}
            </CardContent>
          </Card>
          {customer.notes && (
            <Card>
              <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{customer.notes}</p></CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="card-elevated">
      <CardContent className="pt-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold mt-1 tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
