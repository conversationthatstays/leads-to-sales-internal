import { createClient } from "@/lib/supabase/server";
import type { Customer, Lead, Quotation, SaleRecord } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

function hydrateCustomer(c: Customer): Customer {
  return {
    ...c,
    account_owner: demo.profiles.find((p) => p.id === c.account_owner_id) ?? null,
  };
}

export async function getCustomers(search?: string): Promise<Customer[]> {
  if (await isDemoSession()) {
    let list = demo.customers.map(hydrateCustomer);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((c) =>
        [c.company_name, c.primary_contact_name, c.phone, c.email].some((v) => v?.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => (b.total_revenue ?? 0) - (a.total_revenue ?? 0));
  }

  try {
    const supabase = await createClient();
    let query = supabase.from("customers").select("*, account_owner:profiles!customers_account_owner_id_fkey(id, full_name)");
    if (search) {
      const like = `%${search}%`;
      query = query.or(`company_name.ilike.${like},primary_contact_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
    }
    const { data } = await query.order("total_revenue", { ascending: false });
    return (data as unknown as Customer[]) ?? [];
  } catch (err) {
    console.error("Error in getCustomers:", err);
    return [];
  }
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  if (await isDemoSession()) {
    const found = demo.customers.find((c) => c.id === id);
    return found ? hydrateCustomer(found) : null;
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("customers")
      .select("*, account_owner:profiles!customers_account_owner_id_fkey(id, full_name)")
      .eq("id", id)
      .maybeSingle();

    return data as unknown as Customer | null;
  } catch (err) {
    console.error("Error in getCustomerById:", err);
    return null;
  }
}

export async function getCustomerLeads(customerId: string): Promise<Lead[]> {
  if (await isDemoSession()) {
    return demo.leads
      .filter((l) => l.customer_id === customerId)
      .map((l) => ({
        ...l,
        stage: demo.pipelineStages.find((s) => s.id === l.stage_id) ?? null,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase.from("leads").select("*, stage:pipeline_stages(label, color)").eq("customer_id", customerId).order("created_at", { ascending: false });
    return (data as unknown as Lead[]) ?? [];
  } catch (err) {
    console.error("Error in getCustomerLeads:", err);
    return [];
  }
}

export async function getCustomerQuotations(customerId: string): Promise<Quotation[]> {
  if (await isDemoSession()) {
    return demo.quotations
      .filter((q) => q.customer_id === customerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase.from("quotations").select("*").eq("customer_id", customerId).order("created_at", { ascending: false });
    return (data as unknown as Quotation[]) ?? [];
  } catch (err) {
    console.error("Error in getCustomerQuotations:", err);
    return [];
  }
}

export async function getCustomerSales(customerId: string): Promise<SaleRecord[]> {
  if (await isDemoSession()) {
    return demo.sales
      .filter((s) => s.customer_id === customerId)
      .sort((a, b) => (b.closed_at ?? "").localeCompare(a.closed_at ?? ""));
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("sales_records")
      .select("*")
      .eq("customer_id", customerId)
      .order("closed_at", { ascending: false });

    return ((data ?? []) as any[]).map((s) => ({
      ...s,
      amount: Number(s.final_deal_value ?? s.amount ?? 0),
      salesperson_id: s.closed_by ?? s.salesperson_id ?? null,
      notes: s.remarks ?? s.notes ?? null,
    })) as SaleRecord[];
  } catch (err) {
    console.error("Error in getCustomerSales:", err);
    return [];
  }
}

