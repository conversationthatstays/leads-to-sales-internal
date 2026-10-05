import { createClient } from "@/lib/supabase/server";
import type { Opportunity } from "@/types/database";
import { DEMO_MODE } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";

export async function getOpportunities(): Promise<Opportunity[]> {
  if (DEMO_MODE) {
    return demo.allOpportunitiesHydrated();
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("opportunities")
    .select(`
      *,
      stage:pipeline_stages(id, key, label, color),
      salesperson:profiles!opportunities_salesperson_id_fkey(id, full_name),
      product:products(id, name)
    `)
    .order("created_at", { ascending: false });
  return (data as unknown as Opportunity[]) ?? [];
}

