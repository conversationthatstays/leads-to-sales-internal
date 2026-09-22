"use server";

import { createClient } from "@/lib/supabase/server";

export interface SearchResult {
  id: string;
  type: "lead" | "customer" | "quotation" | "opportunity";
  title: string;
  subtitle: string;
  href: string;
}

export async function globalSearch(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const supabase = await createClient();
  const like = `%${q}%`;

  const [leads, customers, quotations, opportunities] = await Promise.all([
    supabase
      .from("leads")
      .select("id, customer_name, company_name, phone, email")
      .or(`customer_name.ilike.${like},company_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`)
      .limit(6),
    supabase
      .from("customers")
      .select("id, company_name, primary_contact_name, phone")
      .or(`company_name.ilike.${like},primary_contact_name.ilike.${like},phone.ilike.${like}`)
      .limit(6),
    supabase.from("quotations").select("id, quote_number, contact_person").ilike("quote_number", like).limit(6),
    supabase.from("opportunities").select("id, deal_name, opportunity_code").ilike("deal_name", like).limit(6),
  ]);

  const results: SearchResult[] = [];

  for (const l of leads.data ?? []) {
    results.push({
      id: l.id,
      type: "lead",
      title: l.customer_name,
      subtitle: l.company_name ?? l.email ?? l.phone ?? "Lead",
      href: `/leads/${l.id}`,
    });
  }
  for (const c of customers.data ?? []) {
    results.push({
      id: c.id,
      type: "customer",
      title: c.company_name,
      subtitle: c.primary_contact_name,
      href: `/customers/${c.id}`,
    });
  }
  for (const q_ of quotations.data ?? []) {
    results.push({
      id: q_.id,
      type: "quotation",
      title: q_.quote_number ?? "Quotation",
      subtitle: q_.contact_person ?? "",
      href: `/quotations/${q_.id}`,
    });
  }
  for (const o of opportunities.data ?? []) {
    results.push({
      id: o.id,
      type: "opportunity",
      title: o.deal_name,
      subtitle: o.opportunity_code ?? "",
      href: `/opportunities/${o.id}`,
    });
  }

  return results;
}
