import type {
  Profile, LeadSource, PipelineStage, Product, Customer, Lead, LeadActivity, LeadNote,
  FollowUp, Opportunity, Quotation, QuotationItem, SaleRecord, TaskItem, AppNotification, AuditLog,
} from "@/types/database";

// A module-level mutable store — persists for the lifetime of the server
// process, which is exactly what a "poke around and see it work" demo needs.
// Not for production use (no persistence across restarts / serverless cold starts).

function id() {
  return crypto.randomUUID();
}

const now = () => new Date().toISOString();

export const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

export const profiles: Profile[] = [
  { id: DEMO_USER_ID, full_name: "You (Demo Admin)", email: "demo@pipelineos.app", phone: "+91 90000 00000", avatar_url: null, role: "admin", manager_id: null, is_active: true, created_at: now(), updated_at: now() },
  { id: "00000000-0000-0000-0000-000000000002", full_name: "Meera Kapoor", email: "meera@pipelineos.app", phone: null, avatar_url: null, role: "sales_manager", manager_id: null, is_active: true, created_at: now(), updated_at: now() },
  { id: "00000000-0000-0000-0000-000000000003", full_name: "Rahul Nair", email: "rahul@pipelineos.app", phone: null, avatar_url: null, role: "sales_executive", manager_id: "00000000-0000-0000-0000-000000000002", is_active: true, created_at: now(), updated_at: now() },
  { id: "00000000-0000-0000-0000-000000000004", full_name: "Ananya Iyer", email: "ananya@pipelineos.app", phone: null, avatar_url: null, role: "sales_executive", manager_id: "00000000-0000-0000-0000-000000000002", is_active: true, created_at: now(), updated_at: now() },
];

export const leadSources: LeadSource[] = [
  "Website", "Referral", "LinkedIn", "WhatsApp", "Instagram", "Facebook", "Google Ads", "Event", "Cold Call", "Partner", "Email", "Other",
].map((name) => ({ id: id(), name, is_system: true, is_active: true, created_at: now() }));

function src(name: string) {
  return leadSources.find((s) => s.name === name)!.id;
}

export const pipelineStages: PipelineStage[] = [
  { id: id(), key: "new", label: "New", position: 1, color: "#64748B", is_won: false, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "contacted", label: "Contacted", position: 2, color: "#0EA5E9", is_won: false, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "qualified", label: "Qualified", position: 3, color: "#2563EB", is_won: false, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "meeting", label: "Meeting", position: 4, color: "#7C3AED", is_won: false, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "proposal", label: "Proposal", position: 5, color: "#F59E0B", is_won: false, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "negotiation", label: "Negotiation", position: 6, color: "#F97316", is_won: false, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "won", label: "Won", position: 7, color: "#16A34A", is_won: true, is_lost: false, is_active: true, created_at: now() },
  { id: id(), key: "lost", label: "Lost", position: 8, color: "#DC2626", is_won: false, is_lost: true, is_active: true, created_at: now() },
];

function stage(key: string) {
  return pipelineStages.find((s) => s.key === key)!;
}

export const products: Product[] = [
  { id: id(), name: "CloudSuite ERP - Standard", sku: "ERP-STD", description: "Cloud ERP for SMEs, up to 25 users", unit_rate: 250000, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "CloudSuite ERP - Enterprise", sku: "ERP-ENT", description: "Cloud ERP, unlimited users, custom modules", unit_rate: 850000, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "SalesBoost CRM License (per seat/yr)", sku: "CRM-SEAT", description: "Annual CRM license per seat", unit_rate: 18000, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Implementation & Onboarding", sku: "SVC-IMPL", description: "One-time implementation services", unit_rate: 150000, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "AMC Support - Gold", sku: "AMC-GOLD", description: "Annual maintenance contract, priority support", unit_rate: 96000, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
];

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000).toISOString();
}
function inDays(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString();
}
function dateOnly(iso: string) {
  return iso.slice(0, 10);
}

export const customers: Customer[] = [
  {
    id: id(), customer_code: "CUST-0001", company_name: "Speedcart Logistics", primary_contact_name: "Nikhil Rao",
    designation: "COO", phone: "+91 98220 99887", email: "nikhil@speedcart.in", location: "Bengaluru",
    billing_address: "Speedcart Logistics, Whitefield, Bengaluru", account_owner_id: "00000000-0000-0000-0000-000000000003",
    total_revenue: 1280000, notes: "Converted from a won deal. High-value strategic account.",
    created_at: daysAgo(40), updated_at: daysAgo(5),
  },
];

let leadCounter = 0;

function mkLead(input: {
  customer_name: string; company_name: string; designation: string; phone: string; email: string; location: string;
  source: string; product: string; requirement: string; value: number; budget: number;
  priority: Lead["priority"]; score: number; owner: 1 | 2 | 3 | 4; stageKey: string; probability: number;
  closing: number; nextFollowUp: number | null; notes: string;
}): Lead {
  const ownerId = `00000000-0000-0000-0000-00000000000${input.owner}`;
  const productId = products.find((p) => p.sku === input.product)?.id ?? null;
  return {
    id: id(),
    lead_code: `LEAD-${String(++leadCounter).padStart(6, "0")}`,
    customer_name: input.customer_name,
    company_name: input.company_name,
    designation: input.designation,
    phone: input.phone,
    alternate_phone: null,
    email: input.email,
    location: input.location,
    lead_source_id: src(input.source),
    product_id: productId,
    requirement: input.requirement,
    estimated_deal_value: input.value,
    budget: input.budget,
    priority: input.priority,
    lead_score: input.score,
    assigned_to: ownerId,
    stage_id: stage(input.stageKey).id,
    probability: input.probability,
    expected_closing_date: dateOnly(inDays(input.closing)),
    last_interaction_at: daysAgo(1),
    next_follow_up_at: input.nextFollowUp === null ? null : inDays(input.nextFollowUp),
    notes: input.notes,
    quotation_value: null,
    status: "open",
    actual_sales_value: null,
    lost_reason: null,
    lost_competitor: null,
    customer_id: null,
    created_by: ownerId,
    updated_by: ownerId,
    is_archived: false,
    created_at: daysAgo(Math.round(Math.random() * 20) + 3),
    updated_at: daysAgo(1),
  };
}

export const leads: Lead[] = [
  mkLead({
    customer_name: "Rohan Mehta", company_name: "Meridian Textiles Pvt Ltd", designation: "Operations Head",
    phone: "+91 98200 11223", email: "rohan.mehta@meridiantex.in", location: "Ahmedabad",
    source: "Website", product: "ERP-STD", requirement: "Looking to replace legacy inventory system with cloud ERP",
    value: 450000, budget: 500000, priority: "high", score: 78, owner: 3, stageKey: "qualified", probability: 55,
    closing: 21, nextFollowUp: 0.16, notes: "Very responsive, decision maker confirmed.",
  }),
  mkLead({
    customer_name: "Ananya Priyadarshini", company_name: "Bluewave Logistics", designation: "Founder & CEO",
    phone: "+91 98450 22331", email: "ananya@bluewavelog.com", location: "Bengaluru",
    source: "Referral", product: "ERP-ENT", requirement: "Multi-warehouse ERP with route optimization",
    value: 1200000, budget: 1500000, priority: "urgent", score: 92, owner: 3, stageKey: "negotiation", probability: 75,
    closing: 10, nextFollowUp: 1, notes: "Referred by existing client Speedcart. Comparing with Zoho.",
  }),
  mkLead({
    customer_name: "Karan Talwar", company_name: "Talwar & Sons Steel", designation: "Director",
    phone: "+91 99870 44556", email: "karan@talwarsteel.in", location: "Ludhiana",
    source: "Cold Call", product: "ERP-STD", requirement: "Basic accounting + inventory for steel trading",
    value: 280000, budget: 300000, priority: "medium", score: 45, owner: 4, stageKey: "contacted", probability: 25,
    closing: 40, nextFollowUp: 2, notes: "Initial call done, needs demo scheduled.",
  }),
  mkLead({
    customer_name: "Priya Nair", company_name: "Coral Health Diagnostics", designation: "IT Manager",
    phone: "+91 90210 33445", email: "priya.nair@coralhealth.in", location: "Kochi",
    source: "LinkedIn", product: "CRM-SEAT", requirement: "Sales CRM for lab equipment sales team",
    value: 216000, budget: 250000, priority: "medium", score: 60, owner: 3, stageKey: "meeting", probability: 40,
    closing: 30, nextFollowUp: 0.12, notes: "Demo scheduled with 3 stakeholders.",
  }),
  mkLead({
    customer_name: "Vikram Desai", company_name: "Desai Agro Exports", designation: "Managing Partner",
    phone: "+91 98980 55667", email: "vikram@desaiagro.com", location: "Nashik",
    source: "Event", product: "ERP-ENT", requirement: "Export compliance + inventory tracking",
    value: 950000, budget: 1000000, priority: "high", score: 70, owner: 4, stageKey: "proposal", probability: 60,
    closing: 15, nextFollowUp: 0.25, notes: "Proposal sent, awaiting board approval.",
  }),
  mkLead({
    customer_name: "Sneha Kulkarni", company_name: "Orbit Fintech Solutions", designation: "CTO",
    phone: "+91 91234 66778", email: "sneha.k@orbitfintech.io", location: "Pune",
    source: "Website", product: "CRM-SEAT", requirement: "CRM for enterprise sales pipeline",
    value: 180000, budget: 200000, priority: "medium", score: 55, owner: 3, stageKey: "new", probability: 10,
    closing: 45, nextFollowUp: 1, notes: "Filled contact form, not yet contacted.",
  }),
  mkLead({
    customer_name: "Arjun Reddy", company_name: "Sunrise Realty Group", designation: "VP Sales",
    phone: "+91 90000 77889", email: "arjun.reddy@sunriserealty.in", location: "Hyderabad",
    source: "WhatsApp", product: "CRM-SEAT", requirement: "Lead management for 40-person sales team",
    value: 720000, budget: 800000, priority: "urgent", score: 88, owner: 4, stageKey: "negotiation", probability: 80,
    closing: 7, nextFollowUp: 0.08, notes: "Final pricing negotiation, competitor is Salesforce.",
  }),
  mkLead({
    customer_name: "Meera Pillai", company_name: "Zenith Pharma Distributors", designation: "Procurement Head",
    phone: "+91 99110 88990", email: "meera.pillai@zenithpharma.in", location: "Chennai",
    source: "Partner", product: "ERP-STD", requirement: "Distribution + batch tracking ERP",
    value: 380000, budget: 400000, priority: "low", score: 30, owner: 3, stageKey: "contacted", probability: 20,
    closing: 60, nextFollowUp: 5, notes: "Low urgency, evaluating multiple vendors.",
  }),
  mkLead({
    customer_name: "Divya Shah", company_name: "GreenLeaf FoodTech", designation: "Co-founder",
    phone: "+91 90987 65432", email: "divya@greenleaffoodtech.com", location: "Surat",
    source: "LinkedIn", product: "ERP-ENT", requirement: "Production planning + procurement ERP",
    value: 680000, budget: 700000, priority: "high", score: 82, owner: 3, stageKey: "qualified", probability: 50,
    closing: 25, nextFollowUp: -1, notes: "Follow-up overdue - reach out today.",
  }),
  mkLead({
    customer_name: "Rahul Chandran", company_name: "Vertex Industrial Supplies", designation: "GM Operations",
    phone: "+91 99001 23456", email: "rahul.c@vertexindustrial.in", location: "Coimbatore",
    source: "Google Ads", product: "ERP-STD", requirement: "Multi-branch inventory sync",
    value: 410000, budget: 450000, priority: "medium", score: 48, owner: 4, stageKey: "meeting", probability: 35,
    closing: 35, nextFollowUp: -0.5, notes: "Overdue follow-up after demo.",
  }),
];

// Won / lost examples
const wonLead = mkLead({
  customer_name: "Nikhil Rao", company_name: "Speedcart Logistics", designation: "COO",
  phone: "+91 98220 99887", email: "nikhil@speedcart.in", location: "Bengaluru",
  source: "Referral", product: "ERP-ENT", requirement: "Fleet + warehouse ERP",
  value: 1350000, budget: 1350000, priority: "urgent", score: 95, owner: 3, stageKey: "won", probability: 100,
  closing: -5, nextFollowUp: null, notes: "Signed after 6-week cycle. Great reference customer.",
});
wonLead.status = "won";
wonLead.actual_sales_value = 1280000;
wonLead.quotation_value = 1350000;
wonLead.customer_id = customers[0].id;
leads.push(wonLead);

const lostLead = mkLead({
  customer_name: "Farhan Sheikh", company_name: "Crescent Apparel Co", designation: "Director",
  phone: "+91 90112 34556", email: "farhan@crescentapparel.in", location: "Mumbai",
  source: "Google Ads", product: "ERP-STD", requirement: "Retail inventory ERP",
  value: 300000, budget: 300000, priority: "medium", score: 50, owner: 4, stageKey: "lost", probability: 0,
  closing: -12, nextFollowUp: null, notes: "Chose competitor due to lower price.",
});
lostLead.status = "lost";
lostLead.lost_reason = "Price too high vs competitor (Zoho Inventory)";
lostLead.lost_competitor = "Zoho";
lostLead.quotation_value = 285000;
leads.push(lostLead);

function hydrateLead(l: Lead): Lead {
  return {
    ...l,
    assigned_profile: profiles.find((p) => p.id === l.assigned_to) ?? null,
    stage: pipelineStages.find((s) => s.id === l.stage_id) ?? null,
    source: leadSources.find((s) => s.id === l.lead_source_id) ?? null,
    product: products.find((p) => p.id === l.product_id) ?? null,
  };
}

export function allLeadsHydrated(): Lead[] {
  return leads.filter((l) => !l.is_archived).map(hydrateLead).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function leadByIdHydrated(id: string): Lead | null {
  const l = leads.find((x) => x.id === id);
  return l ? hydrateLead(l) : null;
}

export const leadActivities: LeadActivity[] = leads.slice(0, 6).map((l) => ({
  id: id(),
  lead_id: l.id,
  type: "lead_created",
  summary: `Lead created for ${l.customer_name}`,
  details: null,
  created_by: l.created_by,
  created_at: l.created_at,
}));

export const leadNotes: LeadNote[] = [];

export const followUps: FollowUp[] = leads
  .filter((l) => l.next_follow_up_at)
  .map((l) => ({
    id: id(),
    lead_id: l.id,
    customer_id: null,
    owner_id: l.assigned_to,
    method: "call",
    scheduled_at: l.next_follow_up_at!,
    status: new Date(l.next_follow_up_at!) < new Date() ? "scheduled" : "scheduled",
    priority: l.priority,
    previous_interaction: null,
    next_action: "Discuss pricing and get final decision",
    result: null,
    notes: null,
    completed_at: null,
    created_by: l.assigned_to,
    created_at: l.created_at,
    updated_at: l.created_at,
  }));

let oppCounter = 0;
function opportunitiesCounter() {
  return ++oppCounter;
}

export const opportunities: Opportunity[] = leads
  .filter((l) => ["qualified", "meeting", "proposal", "negotiation"].includes(pipelineStages.find((s) => s.id === l.stage_id)?.key ?? ""))
  .map((l) => ({
    id: id(),
    opportunity_code: `OPP-${String(opportunitiesCounter()).padStart(6, "0")}`,
    lead_id: l.id,
    customer_id: null,
    deal_name: `${l.company_name} — ${l.requirement?.slice(0, 40) ?? "Deal"}`,
    expected_value: l.estimated_deal_value ?? 0,
    probability: l.probability,
    expected_closing_date: l.expected_closing_date,
    product_id: l.product_id,
    salesperson_id: l.assigned_to,
    stage_id: l.stage_id,
    competitor: null,
    notes: `Auto-created from ${l.lead_code}`,
    status: "open",
    created_at: l.created_at,
    updated_at: l.created_at,
  }));


function hydrateOpportunity(o: Opportunity): Opportunity {
  return {
    ...o,
    stage: pipelineStages.find((s) => s.id === o.stage_id) ?? null,
    salesperson: profiles.find((p) => p.id === o.salesperson_id) ?? null,
    product: products.find((p) => p.id === o.product_id) ?? null,
  };
}
export function allOpportunitiesHydrated(): Opportunity[] {
  return opportunities.map(hydrateOpportunity);
}

export const quotations: Quotation[] = [];
export const quotationItems: QuotationItem[] = [];

(function seedQuotation() {
  const bluewave = leads.find((l) => l.company_name === "Bluewave Logistics")!;
  const q: Quotation = {
    id: id(), quote_number: "QT-2026-00001", version: 1, parent_quotation_id: null,
    lead_id: bluewave.id, customer_id: null, billing_address: `${bluewave.company_name}, ${bluewave.location}`,
    contact_person: bluewave.customer_name, validity_date: dateOnly(inDays(15)), payment_terms: "50% advance, 50% on delivery",
    notes: null, subtotal: 850000, discount_total: 0, tax_total: 153000, grand_total: 1003000, currency: "INR",
    status: "sent", approval_status: "not_required", created_by: bluewave.assigned_to, created_at: daysAgo(3), updated_at: daysAgo(3),
  };
  quotations.push(q);
  quotationItems.push({
    id: id(), quotation_id: q.id, product_id: products.find((p) => p.sku === "ERP-ENT")!.id,
    description: "CloudSuite ERP - Enterprise", quantity: 1, unit_rate: 850000, discount_percent: 0, tax_percent: 18,
    line_total: 850000 * 1.18, position: 0,
  });
})();

function hydrateQuotation(q: Quotation): Quotation {
  const lead = leads.find((l) => l.id === q.lead_id) ?? null;
  return {
    ...q,
    lead: lead ? hydrateLead(lead) : null,
    items: quotationItems.filter((i) => i.quotation_id === q.id),
  };
}
export function allQuotationsHydrated(): Quotation[] {
  return quotations.map(hydrateQuotation).sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export function quotationByIdHydrated(id: string): Quotation | null {
  const q = quotations.find((x) => x.id === id);
  return q ? hydrateQuotation(q) : null;
}

export const sales: SaleRecord[] = [
  { id: id(), lead_id: wonLead.id, opportunity_id: null, customer_id: customers[0].id, quotation_id: null, salesperson_id: "00000000-0000-0000-0000-000000000003", amount: 1280000, closed_at: dateOnly(daysAgo(5)), notes: "Initial ERP Enterprise deal", created_at: daysAgo(5) },
];

export const tasks: TaskItem[] = [
  { id: id(), title: "Send revised proposal to Desai Agro Exports", assigned_to: "00000000-0000-0000-0000-000000000004", priority: "high", due_date: inDays(2), status: "todo", lead_id: leads[4].id, customer_id: null, notes: null, created_by: "00000000-0000-0000-0000-000000000004", created_at: daysAgo(1), updated_at: daysAgo(1) },
  { id: id(), title: "Prepare Q3 pipeline review deck", assigned_to: "00000000-0000-0000-0000-000000000002", priority: "high", due_date: inDays(3), status: "in_progress", lead_id: null, customer_id: null, notes: null, created_by: "00000000-0000-0000-0000-000000000002", created_at: daysAgo(2), updated_at: daysAgo(1) },
  { id: id(), title: "Follow up with Speedcart on renewal", assigned_to: "00000000-0000-0000-0000-000000000003", priority: "medium", due_date: inDays(10), status: "todo", lead_id: null, customer_id: customers[0].id, notes: null, created_by: "00000000-0000-0000-0000-000000000003", created_at: daysAgo(1), updated_at: daysAgo(1) },
];

export const notifications: AppNotification[] = [
  { id: id(), recipient_id: DEMO_USER_ID, type: "follow_up_overdue", title: "Overdue follow-up", body: "GreenLeaf FoodTech follow-up is overdue", link: "/follow-ups", is_read: false, created_at: daysAgo(0) },
  { id: id(), recipient_id: DEMO_USER_ID, type: "deal_won", title: "Deal Won!", body: "Speedcart Logistics closed for ₹12,80,000", link: "/customers", is_read: false, created_at: daysAgo(5) },
  { id: id(), recipient_id: DEMO_USER_ID, type: "high_value_lead", title: "High value lead", body: "Bluewave Logistics (₹12,00,000) is in Negotiation", link: "/pipeline", is_read: true, created_at: daysAgo(2) },
];

export const auditLogs: AuditLog[] = [
  { id: id(), actor_id: "00000000-0000-0000-0000-000000000003", action: "stage_changed", entity_type: "lead", entity_id: leads[1].id, old_value: { stage: "proposal" }, new_value: { stage: "negotiation" }, created_at: daysAgo(1) },
];

export function addAuditLog(entry: Omit<AuditLog, "id" | "created_at">) {
  auditLogs.unshift({ ...entry, id: id(), created_at: now() });
}

export function addLeadActivity(entry: Omit<LeadActivity, "id" | "created_at">) {
  leadActivities.unshift({ ...entry, id: id(), created_at: now() });
}

export function newId() {
  return id();
}
export { now, daysAgo, inDays, dateOnly };
