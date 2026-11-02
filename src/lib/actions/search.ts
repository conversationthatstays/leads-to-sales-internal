"use server";

import { createClient } from "@/lib/supabase/server";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export interface SearchResult {
  id: string;
  type: "lead" | "customer" | "quotation" | "opportunity";
  title: string;
  subtitle: string;
  href: string;
}

function searchDemo(q: string): SearchResult[] {
  const results: SearchResult[] = [];
  for (const l of demo.leads.filter((x) => !x.is_archived)) {
    if ([l.customer_name, l.company_name, l.phone, l.email, l.lead_code].some((v) => v?.toLowerCase().includes(q))) {
      results.push({
        id: l.id,
        type: "lead",
        title: l.customer_name,
        subtitle: [l.company_name, l.lead_code, l.phone].filter(Boolean).join(" • ") || "Lead",
        href: `/leads/${l.id}`,
      });
      if (results.length >= 6) break;
    }
  }
  for (const c of demo.customers) {
    if ([c.company_name, c.primary_contact_name, c.phone, c.email].some((v) => v?.toLowerCase().includes(q))) {
      results.push({
        id: c.id,
        type: "customer",
        title: c.company_name,
        subtitle: [c.primary_contact_name, c.phone].filter(Boolean).join(" • ") || "Customer",
        href: `/customers/${c.id}`,
      });
    }
  }
  for (const qo of demo.quotations) {
    if ([qo.quote_number, qo.contact_person].some((v) => v?.toLowerCase().includes(q))) {
      results.push({
        id: qo.id,
        type: "quotation",
        title: qo.quote_number ?? "Quotation",
        subtitle: qo.contact_person ?? "",
        href: `/quotations/${qo.id}`,
      });
    }
  }
  for (const opp of demo.opportunities) {
    if ([opp.deal_name, opp.opportunity_code].some((v) => v?.toLowerCase().includes(q))) {
      results.push({
        id: opp.id,
        type: "opportunity",
        title: opp.deal_name,
        subtitle: opp.opportunity_code ?? "",
        href: `/pipeline`,
      });
    }
  }
  return results.slice(0, 15);
}

export async function globalSearch(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  // Sanitize query to prevent PostgREST delimiter syntax errors
  const sanitized = q.replace(/[,%()]/g, " ").trim();
  if (!sanitized) return [];
  const like = `%${sanitized}%`;

  if (await isDemoSession()) {
    return searchDemo(sanitized.toLowerCase());
  }

  const results: SearchResult[] = [];

  try {
    const supabase = await createClient();

    const [leads, customers, quotations, opportunities] = await Promise.all([
      supabase
        .from("leads")
        .select("id, customer_name, company_name, phone, email, lead_code")
        .or(`customer_name.ilike.${like},company_name.ilike.${like},phone.ilike.${like},email.ilike.${like},lead_code.ilike.${like}`)
        .limit(6),
      supabase
        .from("customers")
        .select("id, company_name, primary_contact_name, phone, email, customer_code")
        .or(`company_name.ilike.${like},primary_contact_name.ilike.${like},phone.ilike.${like},email.ilike.${like},customer_code.ilike.${like}`)
        .limit(6),
      supabase
        .from("quotations")
        .select("id, quotation_number, custom_product_name")
        .or(`quotation_number.ilike.${like},custom_product_name.ilike.${like}`)
        .limit(6),
      supabase
        .from("opportunities")
        .select("id, title, opportunity_code, custom_product_name")
        .or(`title.ilike.${like},opportunity_code.ilike.${like},custom_product_name.ilike.${like}`)
        .limit(6),
    ]);

    for (const l of leads.data ?? []) {
      results.push({
        id: l.id,
        type: "lead",
        title: l.customer_name,
        subtitle: [l.company_name, l.lead_code, l.phone].filter(Boolean).join(" • ") || "Lead",
        href: `/leads/${l.id}`,
      });
    }

    for (const c of customers.data ?? []) {
      results.push({
        id: c.id,
        type: "customer",
        title: c.company_name,
        subtitle: [c.primary_contact_name, c.customer_code, c.phone].filter(Boolean).join(" • ") || "Customer",
        href: `/customers/${c.id}`,
      });
    }

    for (const q_ of quotations.data ?? []) {
      results.push({
        id: q_.id,
        type: "quotation",
        title: q_.quotation_number ?? "Quotation",
        subtitle: q_.custom_product_name ? `Product: ${q_.custom_product_name}` : "Commercial Proposal",
        href: `/quotations/${q_.id}`,
      });
    }

    for (const o of opportunities.data ?? []) {
      results.push({
        id: o.id,
        type: "opportunity",
        title: o.title ?? "Opportunity",
        subtitle: o.opportunity_code ? `Code: ${o.opportunity_code}` : "Pipeline Deal",
        href: `/pipeline`,
      });
    }
  } catch (err) {
    console.error("Global search error:", err);
  }

  // Graceful fallback to demo data if live tables are empty or returned no results
  if (results.length === 0) {
    const fallbackResults = searchDemo(sanitized.toLowerCase());
    if (fallbackResults.length > 0) {
      return fallbackResults;
    }
  }

  return results.slice(0, 15);
}

