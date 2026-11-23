"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Lead, LeadPriority } from "@/types/database";
import { isDemoSession, DEMO_USER_COOKIE_NAME } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/store";
import { cookies } from "next/headers";

async function getUserId() {
  if (await isDemoSession()) {
    const cookieStore = await cookies();
    return cookieStore.get(DEMO_USER_COOKIE_NAME)?.value || demo.DEMO_USER_ID;
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

async function logAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  oldValue: unknown,
  newValue: unknown
) {
  if (await isDemoSession()) {
    demo.addAuditLog({
      actor_id: actorId ?? demo.DEMO_USER_ID,
      action,
      entity_type: entityType,
      entity_id: entityId,
      old_value: (oldValue as Record<string, unknown>) ?? null,
      new_value: (newValue as Record<string, unknown>) ?? null,
    });
    return;
  }
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    old_value: oldValue ?? null,
    new_value: newValue ?? null,
  });
}

async function addActivity(
  leadId: string,
  type: string,
  summary: string,
  createdBy: string | null,
  details?: Record<string, unknown>
) {
  if (await isDemoSession()) {
    demo.addLeadActivity({
      lead_id: leadId,
      type: type as any,
      summary,
      details: details ?? null,
      created_by: createdBy ?? demo.DEMO_USER_ID,
    });
    return;
  }
  const supabase = await createClient();
  await supabase.from("lead_activities").insert({
    lead_id: leadId,
    type,
    summary,
    details: details ?? null,
    created_by: createdBy,
  });
}

async function notify(recipientId: string, type: string, title: string, body: string, link: string) {
  if (await isDemoSession()) {
    demo.notifications.unshift({
      id: demo.newId(),
      recipient_id: recipientId,
      type: type as any,
      title,
      body,
      link,
      is_read: false,
      created_at: demo.now(),
    });
    return;
  }
  const supabase = await createClient();
  await supabase.from("notifications").insert({ recipient_id: recipientId, type, title, body, link });
}

export interface DuplicateCheckResult {
  hasDuplicate: boolean;
  matches: { id: string; customer_name: string; company_name: string | null; phone: string | null; email: string | null }[];
}

export async function checkDuplicateLead(phone: string, email: string, company: string): Promise<DuplicateCheckResult> {
  if (await isDemoSession()) {
    const matches = demo.leads.filter((l) => {
      if (phone && l.phone === phone) return true;
      if (email && l.email?.toLowerCase() === email.toLowerCase()) return true;
      if (company && l.company_name?.toLowerCase() === company.toLowerCase()) return true;
      return false;
    });
    return {
      hasDuplicate: matches.length > 0,
      matches: matches.map((m) => ({
        id: m.id,
        customer_name: m.customer_name,
        company_name: m.company_name,
        phone: m.phone,
        email: m.email,
      })),
    };
  }

  const supabase = await createClient();
  const filters: string[] = [];
  if (phone) filters.push(`phone.eq.${phone}`);
  if (email) filters.push(`email.eq.${email}`);
  if (company) filters.push(`company_name.eq.${company}`);
  if (filters.length === 0) return { hasDuplicate: false, matches: [] };

  const { data } = await supabase
    .from("leads")
    .select("id, customer_name, company_name, phone, email")
    .or(filters.join(","))
    .limit(5);

  return { hasDuplicate: (data?.length ?? 0) > 0, matches: data ?? [] };
}

export interface CreateLeadInput {
  customer_name: string;
  company_name?: string;
  designation?: string;
  phone?: string;
  alternate_phone?: string;
  email?: string;
  location?: string;
  lead_source_id?: string;
  product_id?: string;
  custom_product_name?: string;
  requirement?: string;
  estimated_deal_value?: number;
  budget?: number;
  priority: LeadPriority;
  assigned_to?: string;
  stage_id?: string;
  expected_closing_date?: string;
  notes?: string;
}

export async function createLead(input: CreateLeadInput) {
  const userId = await getUserId();
  const score = computeLeadScore(input);

  if (await isDemoSession()) {
    const newLead: Lead = {
      id: demo.newId(),
      lead_code: `LEAD-${String(demo.leads.length + 1).padStart(6, "0")}`,
      customer_name: input.customer_name,
      company_name: input.company_name ?? null,
      designation: input.designation ?? null,
      phone: input.phone ?? null,
      alternate_phone: input.alternate_phone ?? null,
      email: input.email ?? null,
      location: input.location ?? null,
      lead_source_id: input.lead_source_id ?? null,
      product_id: input.product_id ?? null,
      custom_product_name: input.custom_product_name ?? null,
      requirement: input.requirement ?? null,
      estimated_deal_value: input.estimated_deal_value ?? null,
      budget: input.budget ?? null,
      priority: input.priority,
      lead_score: score,
      assigned_to: input.assigned_to ?? userId,
      stage_id: input.stage_id ?? demo.pipelineStages[0].id,
      probability: 20,
      expected_closing_date: input.expected_closing_date ?? demo.dateOnly(demo.inDays(30)),
      last_interaction_at: demo.now(),
      next_follow_up_at: demo.inDays(1),
      notes: input.notes ?? null,
      quotation_value: null,
      status: "open",
      actual_sales_value: null,
      lost_reason: null,
      lost_competitor: null,
      customer_id: null,
      created_by: userId,
      updated_by: userId,
      is_archived: false,
      created_at: demo.now(),
      updated_at: demo.now(),
    };
    demo.leads.unshift(newLead);
    await addActivity(newLead.id, "lead_created", `Lead created for ${input.customer_name}`, userId);
    await logAudit(userId, "lead_created", "lead", newLead.id, null, input);

    if (input.assigned_to && input.assigned_to !== userId) {
      await notify(input.assigned_to, "lead_assigned", "New lead assigned", `${input.customer_name} (${input.company_name ?? "—"}) was assigned to you`, `/leads/${newLead.id}`);
    }

    revalidatePath("/leads");
    revalidatePath("/dashboard");
    revalidatePath("/pipeline");
    return { data: newLead };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .insert({
      ...input,
      lead_score: score,
      created_by: userId,
      updated_by: userId,
      next_follow_up_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    })
    .select()
    .single();

  if (error) return { error: error.message };

  await addActivity(data.id, "lead_created", `Lead created for ${input.customer_name}`, userId);
  await logAudit(userId, "lead_created", "lead", data.id, null, input);

  if (input.assigned_to && input.assigned_to !== userId) {
    await notify(input.assigned_to, "lead_assigned", "New lead assigned", `${input.customer_name} (${input.company_name ?? "—"}) was assigned to you`, `/leads/${data.id}`);
  }

  revalidatePath("/leads");
  revalidatePath("/dashboard");
  revalidatePath("/pipeline");
  return { data };
}

function computeLeadScore(input: Partial<CreateLeadInput>): number {
  let score = 20;
  if (input.budget && input.budget > 0) score += 20;
  if (input.estimated_deal_value && input.estimated_deal_value > 500000) score += 20;
  else if (input.estimated_deal_value && input.estimated_deal_value > 100000) score += 10;
  if (input.priority === "urgent") score += 25;
  else if (input.priority === "high") score += 15;
  else if (input.priority === "medium") score += 5;
  if (input.requirement && input.requirement.length > 20) score += 10;
  if (input.expected_closing_date) score += 10;
  return Math.max(0, Math.min(100, score));
}

async function getUserRole(userId: string | null): Promise<string> {
  if (!userId) return "sales_executive";
  if (await isDemoSession()) {
    const p = demo.profiles.find((profile) => profile.id === userId);
    return p?.role ?? "admin";
  }
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (data?.role) return data.role;
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.user_metadata?.role) return user.user_metadata.role;
  if (user?.email?.toLowerCase().includes("admin")) return "admin";
  return "sales_executive";
}

export async function updateLead(id: string, patch: Record<string, unknown>) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === id);
    if (!lead) return { error: "Lead not found" };
    const before = { ...lead };

    const scoreInput = {
      budget: patch.budget !== undefined ? (patch.budget as number) : lead.budget ?? undefined,
      estimated_deal_value: patch.estimated_deal_value !== undefined ? (patch.estimated_deal_value as number) : lead.estimated_deal_value ?? undefined,
      priority: (patch.priority !== undefined ? patch.priority : lead.priority) as LeadPriority,
      requirement: patch.requirement !== undefined ? (patch.requirement as string) : lead.requirement ?? undefined,
      expected_closing_date: patch.expected_closing_date !== undefined ? (patch.expected_closing_date as string) : lead.expected_closing_date ?? undefined,
    };
    const lead_score = computeLeadScore(scoreInput);

    Object.assign(lead, patch, { lead_score, updated_by: userId, updated_at: demo.now() });
    await addActivity(id, "status_change", "Lead details updated", userId);
    await logAudit(userId, "lead_updated", "lead", id, before, patch);
    revalidatePath(`/leads/${id}`);
    revalidatePath("/leads");
    revalidatePath("/pipeline");
    revalidatePath("/dashboard");
    return { data: lead };
  }

  const supabase = await createClient();
  const { data: before } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (!before) return { error: "Lead not found" };

  const scoreInput = {
    budget: patch.budget !== undefined ? (patch.budget as number) : before.budget ?? undefined,
    estimated_deal_value: patch.estimated_deal_value !== undefined ? (patch.estimated_deal_value as number) : before.estimated_deal_value ?? undefined,
    priority: (patch.priority !== undefined ? patch.priority : before.priority) as LeadPriority,
    requirement: patch.requirement !== undefined ? (patch.requirement as string) : before.requirement ?? undefined,
    expected_closing_date: patch.expected_closing_date !== undefined ? (patch.expected_closing_date as string) : before.expected_closing_date ?? undefined,
  };
  const lead_score = computeLeadScore(scoreInput);

  const { data, error } = await supabase
    .from("leads")
    .update({ ...patch, lead_score, updated_by: userId })
    .eq("id", id)
    .select()
    .single();

  if (error) return { error: error.message };

  await addActivity(id, "status_change", "Lead details updated", userId);
  await logAudit(userId, "lead_updated", "lead", id, before, patch);
  revalidatePath(`/leads/${id}`);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return { data };
}

export async function reassignLead(id: string, newAssignee: string, reason?: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === id);
    if (!lead) return { error: "Lead not found" };
    const prevAssignee = lead.assigned_to;
    lead.assigned_to = newAssignee;
    lead.updated_by = userId;
    lead.updated_at = demo.now();
    await addActivity(id, "lead_reassigned", "Lead reassigned", userId, { from: prevAssignee, to: newAssignee });
    await logAudit(userId, "lead_reassigned", "lead", id, { assigned_to: prevAssignee }, { assigned_to: newAssignee });
    await notify(newAssignee, "lead_reassigned", "Lead reassigned to you", `${lead.customer_name} (${lead.company_name ?? "—"})`, `/leads/${id}`);

    revalidatePath(`/leads/${id}`);
    revalidatePath("/leads");
    revalidatePath("/pipeline");
    return { success: true };
  }

  const supabase = await createClient();
  const { data: before } = await supabase.from("leads").select("assigned_to, customer_name, company_name").eq("id", id).single();

  await supabase.from("leads").update({ assigned_to: newAssignee, updated_by: userId }).eq("id", id);
  await supabase.from("lead_assignments").insert({
    lead_id: id,
    assigned_from: before?.assigned_to ?? null,
    assigned_to: newAssignee,
    assigned_by: userId,
    reason: reason ?? null,
  });
  await addActivity(id, "lead_reassigned", "Lead reassigned", userId, { from: before?.assigned_to, to: newAssignee });
  await logAudit(userId, "lead_reassigned", "lead", id, { assigned_to: before?.assigned_to }, { assigned_to: newAssignee });
  await notify(newAssignee, "lead_reassigned", "Lead reassigned to you", `${before?.customer_name ?? "A lead"} (${before?.company_name ?? "—"})`, `/leads/${id}`);

  revalidatePath(`/leads/${id}`);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  return { success: true };
}

export async function changeLeadStage(id: string, stageId: string, stageLabel: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === id);
    if (!lead) return { error: "Lead not found" };
    lead.stage_id = stageId;
    lead.updated_by = userId;
    lead.last_interaction_at = demo.now();
    lead.updated_at = demo.now();
    await addActivity(id, "status_change", `Stage changed to ${stageLabel}`, userId, { stage: stageLabel });
    await logAudit(userId, "stage_changed", "lead", id, null, { stage: stageLabel });

    revalidatePath(`/leads/${id}`);
    revalidatePath("/leads");
    revalidatePath("/pipeline");
    revalidatePath("/dashboard");
    return { success: true };
  }

  const supabase = await createClient();
  await supabase.from("leads").update({ stage_id: stageId, updated_by: userId, last_interaction_at: new Date().toISOString() }).eq("id", id);
  await addActivity(id, "status_change", `Stage changed to ${stageLabel}`, userId, { stage: stageLabel });
  await logAudit(userId, "stage_changed", "lead", id, null, { stage: stageLabel });

  revalidatePath(`/leads/${id}`);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return { success: true };
}

export interface MarkWonInput {
  finalValue: number;
  closingDate: string;
  notes?: string;
}

export async function markLeadWon(id: string, input: MarkWonInput, wonStageId: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === id);
    if (!lead) return { error: "Lead not found" };
    lead.stage_id = wonStageId;
    lead.status = "won";
    lead.actual_sales_value = input.finalValue;
    lead.expected_closing_date = input.closingDate;
    lead.notes = input.notes ? `${lead.notes ?? ""}\n\n[Won] ${input.notes}`.trim() : lead.notes;
    lead.updated_by = userId;
    lead.updated_at = demo.now();

    let customerId = lead.customer_id;
    if (!customerId) {
      const newCust = {
        id: demo.newId(),
        customer_code: `CUST-${String(demo.customers.length + 1).padStart(4, "0")}`,
        company_name: lead.company_name ?? lead.customer_name,
        primary_contact_name: lead.customer_name,
        designation: lead.designation,
        phone: lead.phone,
        email: lead.email,
        location: lead.location,
        billing_address: lead.location,
        account_owner_id: lead.assigned_to,
        total_revenue: input.finalValue,
        notes: `Converted from ${lead.lead_code}.`,
        created_at: demo.now(),
        updated_at: demo.now(),
      };
      demo.customers.unshift(newCust);
      customerId = newCust.id;
      lead.customer_id = customerId;
    } else {
      const existing = demo.customers.find((c) => c.id === customerId);
      if (existing) existing.total_revenue = (existing.total_revenue ?? 0) + input.finalValue;
    }

    demo.sales.unshift({
      id: demo.newId(),
      lead_id: id,
      opportunity_id: null,
      customer_id: customerId,
      quotation_id: null,
      salesperson_id: lead.assigned_to ?? userId,
      amount: input.finalValue,
      closed_at: input.closingDate,
      notes: input.notes ?? null,
      created_at: demo.now(),
    });

    await addActivity(id, "deal_won", `Deal won — ${lead.company_name ?? lead.customer_name}`, userId, { amount: input.finalValue });
    await logAudit(userId, "deal_won", "lead", id, null, input);

    if (lead.assigned_to) {
      await notify(lead.assigned_to, "deal_won", "Deal Won! 🎉", `${lead.company_name ?? lead.customer_name} closed for ${input.finalValue.toLocaleString("en-IN")}`, `/customers`);
    }

    revalidatePath(`/leads/${id}`);
    revalidatePath("/leads");
    revalidatePath("/pipeline");
    revalidatePath("/customers");
    revalidatePath("/dashboard");
    return { success: true, customerId };
  }

  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).single();
  if (!lead) return { error: "Lead not found" };

  await supabase
    .from("leads")
    .update({
      stage_id: wonStageId,
      status: "won",
      actual_sales_value: input.finalValue,
      expected_closing_date: input.closingDate,
      notes: input.notes ? `${lead.notes ?? ""}\n\n[Won] ${input.notes}`.trim() : lead.notes,
      updated_by: userId,
    })
    .eq("id", id);

  // create or find customer
  let customerId = lead.customer_id as string | null;
  if (!customerId) {
    const { data: customer } = await supabase
      .from("customers")
      .insert({
        company_name: lead.company_name ?? lead.customer_name,
        primary_contact_name: lead.customer_name,
        designation: lead.designation,
        phone: lead.phone,
        email: lead.email,
        location: lead.location,
        account_owner_id: lead.assigned_to,
        total_revenue: input.finalValue,
        notes: `Converted from ${lead.lead_code ?? "lead"}.`,
      })
      .select()
      .single();
    customerId = customer?.id ?? null;
    if (customerId) {
      await supabase.from("leads").update({ customer_id: customerId }).eq("id", id);
    }
  } else {
    const { data: existing } = await supabase.from("customers").select("total_revenue").eq("id", customerId).single();
    await supabase
      .from("customers")
      .update({ total_revenue: (existing?.total_revenue ?? 0) + input.finalValue })
      .eq("id", customerId);
  }

  await supabase.from("sales_records").insert({
    lead_id: id,
    customer_id: customerId,
    closed_by: lead.assigned_to,
    final_deal_value: input.finalValue,
    closed_at: input.closingDate,
    remarks: input.notes ?? null,
  });

  await addActivity(id, "deal_won", `Deal won — ${lead.company_name ?? lead.customer_name}`, userId, { amount: input.finalValue });
  await logAudit(userId, "deal_won", "lead", id, null, input);

  if (lead.assigned_to) {
    await notify(lead.assigned_to, "deal_won", "Deal Won! 🎉", `${lead.company_name ?? lead.customer_name} closed for the amount recorded.`, `/customers`);
  }

  revalidatePath(`/leads/${id}`);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { success: true, customerId };
}

export interface MarkLostInput {
  category: string;
  reason: string;
  competitor?: string;
  futureFollowUpDate?: string;
  notes?: string;
}

export async function markLeadLost(id: string, input: MarkLostInput, lostStageId: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === id);
    if (!lead) return { error: "Lead not found" };
    lead.stage_id = lostStageId;
    lead.status = "lost";
    lead.lost_reason = input.reason;
    lead.lost_category = input.category;
    lead.lost_competitor = input.competitor ?? null;
    lead.next_follow_up_at = input.futureFollowUpDate ?? null;
    lead.notes = input.notes ? `${lead.notes ?? ""}\n\n[Lost] ${input.notes}`.trim() : lead.notes;
    lead.updated_by = userId;
    lead.updated_at = demo.now();

    await addActivity(id, "deal_lost", `Deal lost — ${input.reason}`, userId, input as unknown as Record<string, unknown>);
    await logAudit(userId, "deal_lost", "lead", id, null, input);

    revalidatePath(`/leads/${id}`);
    revalidatePath("/leads");
    revalidatePath("/pipeline");
    revalidatePath("/dashboard");
    return { success: true };
  }

  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).single();
  if (!lead) return { error: "Lead not found" };

  await supabase
    .from("leads")
    .update({
      stage_id: lostStageId,
      status: "lost",
      lost_reason: input.reason,
      lost_category: input.category,
      lost_competitor: input.competitor ?? null,
      next_follow_up_at: input.futureFollowUpDate ?? null,
      notes: input.notes ? `${lead.notes ?? ""}\n\n[Lost] ${input.notes}`.trim() : lead.notes,
      updated_by: userId,
    })
    .eq("id", id);

  await addActivity(id, "deal_lost", `Deal lost — ${input.reason}`, userId, input as unknown as Record<string, unknown>);
  await logAudit(userId, "deal_lost", "lead", id, null, input);

  revalidatePath(`/leads/${id}`);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function addLeadNote(leadId: string, body: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    demo.leadNotes.unshift({
      id: demo.newId(),
      lead_id: leadId,
      body,
      created_by: userId,
      created_at: demo.now(),
    });
    await addActivity(leadId, "note_added", body.slice(0, 120), userId);
    revalidatePath(`/leads/${leadId}`);
    return { success: true };
  }

  const supabase = await createClient();
  await supabase.from("lead_notes").insert({ lead_id: leadId, content: body, author_id: userId });
  await addActivity(leadId, "note_added", body.slice(0, 120), userId);
  revalidatePath(`/leads/${leadId}`);
  return { success: true };
}

export async function scheduleFollowUp(input: {
  lead_id?: string;
  customer_id?: string;
  owner_id: string;
  method: string;
  scheduled_at: string;
  next_action?: string;
  priority: LeadPriority;
}) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    demo.followUps.unshift({
      id: demo.newId(),
      lead_id: input.lead_id ?? null,
      customer_id: input.customer_id ?? null,
      owner_id: input.owner_id,
      method: input.method as any,
      scheduled_at: input.scheduled_at,
      status: "scheduled",
      priority: input.priority,
      previous_interaction: null,
      next_action: input.next_action ?? null,
      result: null,
      notes: null,
      completed_at: null,
      created_by: userId,
      created_at: demo.now(),
      updated_at: demo.now(),
    });

    if (input.lead_id) {
      const lead = demo.leads.find((l) => l.id === input.lead_id);
      if (lead) {
        lead.next_follow_up_at = input.scheduled_at;
        lead.updated_at = demo.now();
      }
      await addActivity(input.lead_id, "status_change", "Follow-up scheduled", userId, { scheduled_at: input.scheduled_at });
    }

    revalidatePath("/follow-ups");
    revalidatePath("/leads");
    if (input.lead_id) revalidatePath(`/leads/${input.lead_id}`);
    return { success: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("follow_ups").insert({
    lead_id: input.lead_id ?? null,
    assigned_to: input.owner_id ?? userId,
    channel: input.method ?? "call",
    agenda: input.next_action ?? null,
    scheduled_at: input.scheduled_at,
    is_completed: false,
    created_by: userId,
  });
  if (error) return { error: error.message };

  if (input.lead_id) {
    await supabase.from("leads").update({ next_follow_up_at: input.scheduled_at }).eq("id", input.lead_id);
    await addActivity(input.lead_id, "status_change", "Follow-up scheduled", userId, { scheduled_at: input.scheduled_at });
  }

  revalidatePath("/follow-ups");
  revalidatePath("/leads");
  if (input.lead_id) revalidatePath(`/leads/${input.lead_id}`);
  return { success: true };
}

export async function completeFollowUp(id: string, result: string, notes: string, nextFollowUpDate?: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const fu = demo.followUps.find((f) => f.id === id);
    if (!fu) return { error: "Follow-up not found" };
    fu.status = "completed";
    fu.result = result;
    fu.notes = notes;
    fu.completed_at = demo.now();

    if (fu.lead_id) {
      const lead = demo.leads.find((l) => l.id === fu.lead_id);
      if (lead) {
        lead.last_interaction_at = demo.now();
        if (nextFollowUpDate) lead.next_follow_up_at = nextFollowUpDate;
      }
      await addActivity(fu.lead_id, fu.method as any, `Follow-up completed: ${result}`, userId, { notes });

      if (nextFollowUpDate) {
        demo.followUps.unshift({
          id: demo.newId(),
          lead_id: fu.lead_id,
          customer_id: fu.customer_id,
          owner_id: fu.owner_id,
          method: fu.method,
          scheduled_at: nextFollowUpDate,
          status: "scheduled",
          priority: fu.priority,
          previous_interaction: result,
          next_action: "Follow up as planned",
          result: null,
          notes: null,
          completed_at: null,
          created_by: userId,
          created_at: demo.now(),
          updated_at: demo.now(),
        });
      }
    }

    revalidatePath("/follow-ups");
    revalidatePath("/leads");
    if (fu.lead_id) revalidatePath(`/leads/${fu.lead_id}`);
    return { success: true };
  }

  const supabase = await createClient();
  const { data: fu } = await supabase.from("follow_ups").select("*").eq("id", id).single();

  await supabase
    .from("follow_ups")
    .update({ is_completed: true, completion_notes: notes || result, completed_at: new Date().toISOString() })
    .eq("id", id);

  if (fu?.lead_id) {
    const channel = fu.channel ?? fu.method ?? "call";
    const actType = channel === "call" ? "call" : channel === "email" ? "email" : channel === "whatsapp" ? "whatsapp" : "meeting";
    await addActivity(fu.lead_id, actType, `Follow-up completed: ${result}`, userId, { notes });
    await supabase.from("leads").update({ last_interaction_at: new Date().toISOString() }).eq("id", fu.lead_id);

    if (nextFollowUpDate) {
      await supabase.from("follow_ups").insert({
        lead_id: fu.lead_id,
        assigned_to: fu.assigned_to ?? fu.owner_id ?? userId,
        channel: channel,
        scheduled_at: nextFollowUpDate,
        is_completed: false,
        agenda: result ?? null,
        created_by: userId,
      });
      await supabase.from("leads").update({ next_follow_up_at: nextFollowUpDate }).eq("id", fu.lead_id);
    }
  }

  revalidatePath("/follow-ups");
  revalidatePath("/leads");
  if (fu?.lead_id) revalidatePath(`/leads/${fu.lead_id}`);
  return { success: true };
}

export async function convertLeadToOpportunity(leadId: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === leadId);
    if (!lead) return { error: "Lead not found" };

    const opp = {
      id: demo.newId(),
      opportunity_code: `OPP-${String(demo.opportunities.length + 1).padStart(6, "0")}`,
      lead_id: leadId,
      customer_id: lead.customer_id,
      deal_name: `${lead.company_name ?? lead.customer_name} — ${lead.requirement ?? "Deal"}`.slice(0, 120),
      expected_value: lead.estimated_deal_value ?? 0,
      probability: lead.probability ?? 20,
      expected_closing_date: lead.expected_closing_date,
      product_id: lead.product_id,
      custom_product_name: lead.custom_product_name ?? null,
      salesperson_id: lead.assigned_to ?? userId,
      stage_id: lead.stage_id,
      competitor: null,
      notes: `Created from ${lead.lead_code}`,
      status: "open" as const,
      created_at: demo.now(),
      updated_at: demo.now(),
    };
    demo.opportunities.unshift(opp);

    await addActivity(leadId, "status_change", "Converted to opportunity", userId);
    revalidatePath("/opportunities");
    revalidatePath(`/leads/${leadId}`);
    return { data: opp };
  }

  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  if (!lead) return { error: "Lead not found" };

  const { data, error } = await supabase
    .from("opportunities")
    .insert({
      lead_id: leadId,
      customer_id: lead.customer_id,
      title: `${lead.company_name ?? lead.customer_name} — ${lead.requirement ?? "Deal"}`.slice(0, 120),
      deal_value: lead.estimated_deal_value ?? 0,
      probability: lead.probability ?? 20,
      expected_closing_date: lead.expected_closing_date,
      custom_product_name: lead.custom_product_name,
      assigned_to: lead.assigned_to ?? userId,
      stage_id: lead.stage_id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  await addActivity(leadId, "status_change", "Converted to opportunity", userId);
  revalidatePath("/opportunities");
  revalidatePath(`/leads/${leadId}`);
  return { data };
}

export async function archiveLead(id: string) {
  const userId = await getUserId();

  if (await isDemoSession()) {
    const lead = demo.leads.find((l) => l.id === id);
    if (lead) {
      lead.is_archived = true;
      lead.status = "archived";
      lead.updated_by = userId;
    }
    revalidatePath("/leads");
    return { success: true };
  }

  const supabase = await createClient();
  await supabase.from("leads").update({ is_archived: true, status: "archived", updated_by: userId }).eq("id", id);
  revalidatePath("/leads");
  return { success: true };
}

export async function deleteLead(id: string) {
  const userId = await getUserId();
  const role = await getUserRole(userId);

  if (role !== "admin") {
    return { error: "Permission denied: Only administrators can delete leads." };
  }

  if (await isDemoSession()) {
    const leadIndex = demo.leads.findIndex((l) => l.id === id);
    if (leadIndex === -1) return { error: "Lead not found" };
    const [lead] = demo.leads.splice(leadIndex, 1);

    // Clean up dependent demo entities
    for (let i = demo.followUps.length - 1; i >= 0; i--) {
      if (demo.followUps[i].lead_id === id) demo.followUps.splice(i, 1);
    }
    for (let i = demo.leadActivities.length - 1; i >= 0; i--) {
      if (demo.leadActivities[i].lead_id === id) demo.leadActivities.splice(i, 1);
    }
    for (let i = demo.leadNotes.length - 1; i >= 0; i--) {
      if (demo.leadNotes[i].lead_id === id) demo.leadNotes.splice(i, 1);
    }
    for (let i = demo.tasks.length - 1; i >= 0; i--) {
      if (demo.tasks[i].lead_id === id) demo.tasks.splice(i, 1);
    }
    for (const opp of demo.opportunities) {
      if (opp.lead_id === id) opp.lead_id = null as any;
    }
    for (const q of demo.quotations) {
      if (q.lead_id === id) q.lead_id = null as any;
    }

    await logAudit(userId, "lead_deleted", "lead", id, lead, null);
    revalidatePath("/leads");
    revalidatePath("/pipeline");
    revalidatePath("/dashboard");
    return { success: true };
  }

  const supabase = await createClient();
  const { data: before } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (!before) return { error: "Lead not found" };

  const { error } = await supabase.from("leads").delete().eq("id", id);
  if (error) return { error: error.message };

  await logAudit(userId, "lead_deleted", "lead", id, before, null);
  revalidatePath("/leads");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return { success: true };
}


