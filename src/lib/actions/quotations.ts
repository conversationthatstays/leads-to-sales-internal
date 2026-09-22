"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export interface QuotationLineItemInput {
  product_id?: string;
  description: string;
  quantity: number;
  unit_rate: number;
  discount_percent: number;
  tax_percent: number;
}

export interface CreateQuotationInput {
  lead_id?: string;
  customer_id?: string;
  contact_person?: string;
  billing_address?: string;
  validity_date?: string;
  payment_terms?: string;
  notes?: string;
  items: QuotationLineItemInput[];
}

function computeTotals(items: QuotationLineItemInput[]) {
  let subtotal = 0, discountTotal = 0, taxTotal = 0;
  const lineItems = items.map((item) => {
    const gross = item.quantity * item.unit_rate;
    const discount = gross * (item.discount_percent / 100);
    const taxable = gross - discount;
    const tax = taxable * (item.tax_percent / 100);
    const lineTotal = taxable + tax;
    subtotal += gross;
    discountTotal += discount;
    taxTotal += tax;
    return { ...item, line_total: lineTotal };
  });
  return { lineItems, subtotal, discountTotal, taxTotal, grandTotal: subtotal - discountTotal + taxTotal };
}

export async function createQuotation(input: CreateQuotationInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { lineItems, subtotal, discountTotal, taxTotal, grandTotal } = computeTotals(input.items);

  const { data: quotation, error } = await supabase
    .from("quotations")
    .insert({
      lead_id: input.lead_id ?? null,
      customer_id: input.customer_id ?? null,
      contact_person: input.contact_person ?? null,
      billing_address: input.billing_address ?? null,
      validity_date: input.validity_date ?? null,
      payment_terms: input.payment_terms ?? null,
      notes: input.notes ?? null,
      subtotal,
      discount_total: discountTotal,
      tax_total: taxTotal,
      grand_total: grandTotal,
      status: "draft",
      created_by: user?.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  const { error: itemsError } = await supabase.from("quotation_items").insert(
    lineItems.map((item, i) => ({
      quotation_id: quotation.id,
      product_id: item.product_id ?? null,
      description: item.description,
      quantity: item.quantity,
      unit_rate: item.unit_rate,
      discount_percent: item.discount_percent,
      tax_percent: item.tax_percent,
      line_total: item.line_total,
      position: i,
    }))
  );

  if (itemsError) return { error: itemsError.message };

  if (input.lead_id) {
    await supabase.from("leads").update({ quotation_value: grandTotal }).eq("id", input.lead_id);
    await supabase.from("lead_activities").insert({
      lead_id: input.lead_id,
      type: "quotation_sent",
      summary: `Quotation ${quotation.quote_number} created (${grandTotal.toLocaleString("en-IN")})`,
      created_by: user?.id,
    });
  }

  revalidatePath("/quotations");
  return { data: quotation };
}

export async function updateQuotationStatus(id: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("quotations").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/quotations/${id}`);
  revalidatePath("/quotations");
  return { success: true };
}
