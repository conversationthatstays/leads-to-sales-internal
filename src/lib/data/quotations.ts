import { createClient } from "@/lib/supabase/server";
import type { Quotation } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getQuotations(): Promise<Quotation[]> {
  if (await isDemoSession()) {
    return demo.allQuotationsHydrated();
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("quotations")
      .select("*, lead:leads(id, customer_name, company_name)")
      .order("created_at", { ascending: false });

    return ((data ?? []) as any[]).map((q) => ({
      ...q,
      quote_number: q.quotation_number ?? q.quote_number,
      grand_total: Number(q.total_amount ?? q.grand_total ?? 0),
    })) as Quotation[];
  } catch (err) {
    console.error("Error in getQuotations:", err);
    return [];
  }
}

export async function getQuotationById(id: string): Promise<Quotation | null> {
  if (await isDemoSession()) {
    return demo.quotationByIdHydrated(id);
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("quotations")
      .select("*, lead:leads(id, customer_name, company_name, phone, email), items:quotation_items(*)")
      .eq("id", id)
      .maybeSingle();

    if (!data) return null;
    return {
      ...(data as any),
      quote_number: (data as any).quotation_number ?? (data as any).quote_number,
      grand_total: Number((data as any).total_amount ?? (data as any).grand_total ?? 0),
    } as Quotation;
  } catch (err) {
    console.error("Error in getQuotationById:", err);
    return null;
  }
}

