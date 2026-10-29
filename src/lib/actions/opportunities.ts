"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isDemoSession, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";
import type { Opportunity } from "@/types/database";

export interface CreateOpportunityInput {
  deal_name: string;
  expected_value: number;
  lead_id?: string;
  customer_id?: string;
  product_id?: string;
  custom_product_name?: string;
  salesperson_id?: string;
  stage_id?: string;
  expected_closing_date?: string;
  competitor?: string;
  notes?: string;
}

export async function createOpportunity(input: CreateOpportunityInput) {
  if (await isDemoSession()) {
    const cookieStore = await cookies();
    const userId = cookieStore.get(DEMO_USER_COOKIE_NAME)?.value || demo.DEMO_USER_ID;
    const opp: Opportunity = {
      id: demo.newId(),
      opportunity_code: `OPP-${String(demo.opportunities.length + 1).padStart(6, "0")}`,
      deal_name: input.deal_name,
      expected_value: input.expected_value,
      lead_id: input.lead_id ?? null,
      customer_id: input.customer_id ?? null,
      product_id: input.product_id ?? null,
      custom_product_name: input.custom_product_name ?? null,
      salesperson_id: input.salesperson_id ?? userId,
      stage_id: input.stage_id ?? demo.pipelineStages[0].id,
      expected_closing_date: input.expected_closing_date ?? demo.dateOnly(demo.inDays(30)),
      competitor: input.competitor ?? null,
      notes: input.notes ?? null,
      probability: 25,
      status: "open",
      created_at: demo.now(),
      updated_at: demo.now(),
    };
    demo.opportunities.unshift(opp);
    revalidatePath("/opportunities");
    revalidatePath("/dashboard");
    return { data: opp };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("opportunities")
    .insert({
      title: input.deal_name,
      deal_value: input.expected_value,
      lead_id: input.lead_id ?? null,
      customer_id: input.customer_id ?? null,
      custom_product_name: input.custom_product_name ?? null,
      assigned_to: input.salesperson_id ?? user?.id ?? null,
      stage_id: input.stage_id ?? null,
      expected_closing_date: input.expected_closing_date ?? null,
    })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/opportunities");
  revalidatePath("/dashboard");
  return { data };
}

export async function updateOpportunityStage(id: string, stageId: string) {
  if (await isDemoSession()) {
    const opp = demo.opportunities.find((o) => o.id === id);
    if (opp) {
      opp.stage_id = stageId;
      opp.updated_at = demo.now();
    }
    revalidatePath("/opportunities");
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("opportunities").update({ stage_id: stageId }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/opportunities");
  return { success: true };
}

