"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isDemoSession, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";
import type { Customer } from "@/types/database";

export interface CreateCustomerInput {
  company_name: string;
  primary_contact_name: string;
  designation?: string;
  phone?: string;
  email?: string;
  location?: string;
  billing_address?: string;
  account_owner_id?: string;
  notes?: string;
}

export async function createCustomer(input: CreateCustomerInput) {
  if (await isDemoSession()) {
    const cookieStore = await cookies();
    const userId = cookieStore.get(DEMO_USER_COOKIE_NAME)?.value || demo.DEMO_USER_ID;
    const newCustomer: Customer = {
      id: demo.newId(),
      customer_code: `CUST-${String(demo.customers.length + 1).padStart(4, "0")}`,
      company_name: input.company_name,
      primary_contact_name: input.primary_contact_name,
      designation: input.designation ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      location: input.location ?? null,
      billing_address: input.billing_address ?? null,
      account_owner_id: input.account_owner_id ?? userId,
      total_revenue: 0,
      notes: input.notes ?? null,
      created_at: demo.now(),
      updated_at: demo.now(),
    };
    demo.customers.unshift(newCustomer);
    demo.addAuditLog({
      actor_id: userId,
      action: "customer_created",
      entity_type: "customer",
      entity_id: newCustomer.id,
      old_value: null,
      new_value: input as any,
    });
    revalidatePath("/customers");
    return { data: newCustomer };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("customers")
    .insert({ ...input, account_owner_id: input.account_owner_id ?? user?.id })
    .select()
    .single();

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: user?.id,
    action: "customer_created",
    entity_type: "customer",
    entity_id: data.id,
    new_value: input,
  });

  revalidatePath("/customers");
  return { data };
}

export async function updateCustomer(id: string, patch: Record<string, unknown>) {
  if (await isDemoSession()) {
    const cust = demo.customers.find((c) => c.id === id);
    if (cust) {
      Object.assign(cust, patch, { updated_at: demo.now() });
    }
    revalidatePath(`/customers/${id}`);
    revalidatePath("/customers");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("customers").update(patch).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/customers/${id}`);
  revalidatePath("/customers");
  return { success: true };
}

