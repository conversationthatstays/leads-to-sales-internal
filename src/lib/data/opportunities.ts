import { createClient } from "@/lib/supabase/server";
import type { Opportunity } from "@/types/database";
import { isDemoSession } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getOpportunities(): Promise<Opportunity[]> {
  if (await isDemoSession()) {
    return demo.allOpportunitiesHydrated();
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("opportunities")
      .select(`
        *,
        stage:pipeline_stages(id, key, label, color),
        assigned_profile:profiles!opportunities_assigned_to_fkey(id, full_name)
      `)
      .order("created_at", { ascending: false });

    return ((data ?? []) as any[]).map((o) => ({
      ...o,
      deal_name: o.title ?? o.deal_name ?? "Opportunity",
      expected_value: Number(o.deal_value ?? o.expected_value ?? 0),
      salesperson: o.assigned_profile ?? o.salesperson ?? null,
      salesperson_id: o.assigned_to ?? o.salesperson_id ?? null,
      status: o.status ?? "open",
    })) as Opportunity[];
  } catch (err) {
    console.error("Error in getOpportunities:", err);
    return [];
  }
}

