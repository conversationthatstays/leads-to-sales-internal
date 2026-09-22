import { createClient } from "@/lib/supabase/server";
import type { Customer, Lead, Quotation, SaleRecord } from "@/types/database";

export async function getCustomers(search?: string): Promise<Customer[]> {
  const supabase = await createClient();
  let query = supabase.from("customers").select("*, account_owner:profiles!customers_account_owner_id_fkey(id, full_name)");
  if (search) {
    const like = `%${search}%`;
    query = query.or(`company_name.ilike.${like},primary_contact_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
  }
  const { data } = await query.order("total_revenue", { ascending: false });
  return (data as unknown as Customer[]) ?? [];
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("*, account_owner:profiles!customers_account_owner_id_fkey(id, full_name)")
    .eq("id", id)
    .maybeSingle();
  return data as unknown as Customer | null;
}

export async function getCustomerLeads(customerId: string): Promise<Lead[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("leads").select("*, stage:pipeline_stages(label, color)").eq("customer_id", customerId).order("created_at", { ascending: false });
  return (data as unknown as Lead[]) ?? [];
}

export async function getCustomerQuotations(customerId: string): Promise<Quotation[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("quotations").select("*").eq("customer_id", customerId).order("created_at", { ascending: false });
  return (data as unknown as Quotation[]) ?? [];
}

export async function getCustomerSales(customerId: string): Promise<SaleRecord[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("sales").select("*").eq("customer_id", customerId).order("closed_at", { ascending: false });
  return (data as unknown as SaleRecord[]) ?? [];
}
