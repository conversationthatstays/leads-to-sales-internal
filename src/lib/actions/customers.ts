"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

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
  const supabase = await createClient();
  const { error } = await supabase.from("customers").update(patch).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/customers/${id}`);
  revalidatePath("/customers");
  return { success: true };
}
