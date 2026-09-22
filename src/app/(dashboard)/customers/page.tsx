import Link from "next/link";
import { getCustomers } from "@/lib/data/customers";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatInrCompact, initials } from "@/lib/format";
import { Building2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const customers = await getCustomers(q);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{customers.length} customer accounts</p>
      </div>

      {customers.length === 0 ? (
        <EmptyState icon={Building2} title="No customers yet" description="Won deals automatically create a customer record here." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => (
            <Link key={c.id} href={`/customers/${c.id}`}>
              <Card className="h-full hover:shadow-md hover:-translate-y-0.5 transition-all card-elevated">
                <CardContent className="pt-5">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10"><AvatarFallback>{initials(c.company_name)}</AvatarFallback></Avatar>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{c.company_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.primary_contact_name}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Total revenue</p>
                      <p className="text-lg font-semibold tabular-nums">{formatInrCompact(c.total_revenue)}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{c.account_owner?.full_name ?? "Unassigned"}</p>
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
