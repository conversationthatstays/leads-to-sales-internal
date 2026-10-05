import { createClient } from "@/lib/supabase/server";
import type { Quotation } from "@/types/database";
import { DEMO_MODE } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getQuotations(): Promise<Quotation[]> {
  if (DEMO_MODE) {
    return demo.allQuotationsHydrated();
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("quotations")
    .select("*, lead:leads(id, customer_name, company_name)")
    .order("created_at", { ascending: false });
  return (data as unknown as Quotation[]) ?? [];
}

export async function getQuotationById(id: string): Promise<Quotation | null> {
  if (DEMO_MODE) {
    return demo.quotationByIdHydrated(id);
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("quotations")
    .select("*, lead:leads(id, customer_name, company_name, phone, email), items:quotation_items(*)")
    .eq("id", id)
    .maybeSingle();
  return data as unknown as Quotation | null;
}

