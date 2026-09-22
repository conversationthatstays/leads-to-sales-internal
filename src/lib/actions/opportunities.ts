"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export interface CreateOpportunityInput {
  deal_name: string;
  expected_value: number;
  lead_id?: string;
  customer_id?: string;
  product_id?: string;
  salesperson_id?: string;
  stage_id?: string;
  expected_closing_date?: string;
  competitor?: string;
  notes?: string;
}

export async function createOpportunity(input: CreateOpportunityInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("opportunities")
    .insert({ ...input, salesperson_id: input.salesperson_id ?? user?.id })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/opportunities");
  revalidatePath("/dashboard");
  return { data };
}

export async function updateOpportunityStage(id: string, stageId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("opportunities").update({ stage_id: stageId }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/opportunities");
  return { success: true };
}
