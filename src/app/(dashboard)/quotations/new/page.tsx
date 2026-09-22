import { getLeads } from "@/lib/data/leads";
import { getProducts } from "@/lib/data/reference";
import { QuotationBuilder } from "@/components/quotations/quotation-builder";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewQuotationPage() {
  const [{ leads }, products] = await Promise.all([getLeads({}, 1, 200), getProducts()]);

  return (
    <div className="mx-auto max-w-[900px] px-4 sm:px-6 py-6 space-y-5">
      <Link href="/quotations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to quotations
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New Quotation</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Build a quotation with multiple line items and automatic totals.</p>
      </div>
      <QuotationBuilder leads={leads} products={products} />
    </div>
  );
}
