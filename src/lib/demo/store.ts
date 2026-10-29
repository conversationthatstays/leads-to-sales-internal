import type {
  Profile, LeadSource, PipelineStage, Product, Customer, Lead, LeadActivity, LeadNote,
  FollowUp, Opportunity, Quotation, QuotationItem, SaleRecord, TaskItem, AppNotification, AuditLog,
} from "@/types/database";

// Module-level in-memory store for fallback/demo operation.
// Initial state starts completely clean (zero dummy leads/sales/quotes) for production readiness.

function id() {
  return crypto.randomUUID();
}

const now = () => new Date().toISOString();

export const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

export const profiles: Profile[] = [
  { id: DEMO_USER_ID, full_name: "System Administrator", email: "admin@pipelineos.app", phone: "+91 90000 00000", avatar_url: null, role: "admin", manager_id: null, is_active: true, created_at: now(), updated_at: now() },
  { id: "00000000-0000-0000-0000-000000000002", full_name: "Meera Kapoor", email: "meera@pipelineos.app", phone: "+91 98200 11223", avatar_url: null, role: "sales_manager", manager_id: null, is_active: true, created_at: now(), updated_at: now() },
  { id: "00000000-0000-0000-0000-000000000003", full_name: "Rahul Nair", email: "rahul@pipelineos.app", phone: "+91 98200 44556", avatar_url: null, role: "sales_executive", manager_id: "00000000-0000-0000-0000-000000000002", is_active: true, created_at: now(), updated_at: now() },
  { id: "00000000-0000-0000-0000-000000000004", full_name: "Ananya Iyer", email: "ananya@pipelineos.app", phone: "+91 98200 77889", avatar_url: null, role: "sales_executive", manager_id: "00000000-0000-0000-0000-000000000002", is_active: true, created_at: now(), updated_at: now() },
];

export const leadSources: LeadSource[] = [
  "Website", "Referral", "LinkedIn", "WhatsApp", "Instagram", "Facebook", "Google Ads", "Event", "Cold Call", "Partner", "Email", "Other",
].map((name) => ({ id: id(), name, is_system: true, is_active: true, created_at: now() }));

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

export const products: Product[] = [
  // A. Telecom Network Implementation
  { id: id(), name: "RAN Implementation", sku: "TEL-RAN", category: "Telecom Network Implementation", description: "Radio Access Network implementation and integration", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "BTS Installation & Commissioning", sku: "TEL-BTS", category: "Telecom Network Implementation", description: "Base Transceiver Station site setup and commissioning", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Small Cell Deployment", sku: "TEL-SCELL", category: "Telecom Network Implementation", description: "Small cell and micro cell deployment for network densification", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "5G / 4G Rollout Services", sku: "TEL-5GROLL", category: "Telecom Network Implementation", description: "Comprehensive greenfield and brownfield mobile network rollout", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Microwave Link Installation", sku: "TEL-MWAVE", category: "Telecom Network Implementation", description: "Microwave hop alignment, installation, and link commissioning", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Optical Fiber Cable (OFC) Laying & Splicing", sku: "TEL-OFC", category: "Telecom Network Implementation", description: "Trenching, ducting, blowing, splicing, and OTDR testing of OFC", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Tower Erection & Maintenance", sku: "TEL-TOWER", category: "Telecom Network Implementation", description: "Ground-based and rooftop telecom tower erection and maintenance", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "In-Building Solutions (IBS)", sku: "TEL-IBS", category: "Telecom Network Implementation", description: "Distributed Antenna Systems (DAS) and indoor cellular coverage", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Drive Test & Network Optimization", sku: "TEL-DTEST", category: "Telecom Network Implementation", description: "RF drive testing, benchmarking, and KPI optimization services", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "EMF Survey & Compliance", sku: "TEL-EMF", category: "Telecom Network Implementation", description: "Electromagnetic field radiation measurement and DoT compliance certification", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Telecom Site Audit", sku: "TEL-AUDIT", category: "Telecom Network Implementation", description: "Technical, structural, and electrical safety site audits", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Power Plant & Battery Bank Installation", sku: "TEL-PWR", category: "Telecom Network Implementation", description: "SMPS power plant, battery bank, and DG set installation", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },

  // B. IT and Network Infrastructure
  { id: id(), name: "Enterprise LAN / WAN Setup", sku: "IT-LANWAN", category: "IT and Network Infrastructure", description: "Campus and branch office LAN/WAN design and deployment", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Structured Cabling Solutions", sku: "IT-CABLE", category: "IT and Network Infrastructure", description: "Cat6/Cat6A cabling, patch panels, cable trays, and rack management", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Wi-Fi & Wireless Network Deployment", sku: "IT-WIFI", category: "IT and Network Infrastructure", description: "Enterprise WLAN design, heat mapping, AP deployment, and controller config", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Router & Switch Configuration", sku: "IT-ROUTER", category: "IT and Network Infrastructure", description: "Core, distribution, and access layer routing/switching integration", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Firewall & Network Security Setup", sku: "IT-FIREWALL", category: "IT and Network Infrastructure", description: "Next-Gen Firewall (NGFW), UTM, and perimeter security configuration", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Data Center Setup & Cabling", sku: "IT-DC", category: "IT and Network Infrastructure", description: "Server room, raised flooring, hot/cold aisle containment, and data cabling", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Server Installation & Configuration", sku: "IT-SERVER", category: "IT and Network Infrastructure", description: "Rack/blade server deployment, OS installation, and virtualization setup", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Storage & Backup Solutions", sku: "IT-STORAGE", category: "IT and Network Infrastructure", description: "SAN, NAS, automated backup appliances, and cloud snapshot integration", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Cloud Migration Services", sku: "IT-CLOUD", category: "IT and Network Infrastructure", description: "Workload assessment, cloud architecture, and multi-cloud migration", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "CCTV & Physical Security Systems", sku: "IT-CCTV", category: "IT and Network Infrastructure", description: "IP surveillance cameras, NVRs, video management software, and cabling", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Access Control Systems", sku: "IT-ACS", category: "IT and Network Infrastructure", description: "Biometric, RFID, turnstile, and visitor management systems", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Video Conferencing Setup", sku: "IT-VC", category: "IT and Network Infrastructure", description: "Boardroom AV, Zoom Rooms, Teams Rooms, and smart interactive displays", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "SD-WAN Implementation", sku: "IT-SDWAN", category: "IT and Network Infrastructure", description: "Software-defined wide area network deployment for multi-branch agility", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },

  // C. Managed Services
  { id: id(), name: "Annual Maintenance Contract (AMC) — IT", sku: "MS-AMCIT", category: "Managed Services", description: "Preventive and breakdown IT hardware, network, and systems AMC", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Annual Maintenance Contract (AMC) — Telecom", sku: "MS-AMCTEL", category: "Managed Services", description: "Active and passive telecom infrastructure maintenance contract", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Network Operations Center (NOC) Support", sku: "MS-NOC", category: "Managed Services", description: "24x7x365 network monitoring, incident management, and triage", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Security Operations Center (SOC) Services", sku: "MS-SOC", category: "Managed Services", description: "Managed SIEM, threat hunting, continuous monitoring, and incident response", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Telecom Site Operations & Maintenance (O&M)", sku: "MS-SITOM", category: "Managed Services", description: "Diesel filling, uptime management, and passive infrastructure O&M", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "IT Helpdesk & End-User Support (L1/L2/L3)", sku: "MS-HELPDESK", category: "Managed Services", description: "Tiered desktop, application, and end-user computing support", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Facility Management Services (FMS)", sku: "MS-FMS", category: "Managed Services", description: "On-site technical facility engineering and IT asset management", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Cloud Infrastructure Management", sku: "MS-CLOUDMGMT", category: "Managed Services", description: "AWS, Azure, and GCP monitoring, cost optimization, and sysadmin", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Database Administration Services", sku: "MS-DBA", category: "Managed Services", description: "Remote DBA for PostgreSQL, MySQL, MS SQL, and Oracle databases", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Disaster Recovery Management", sku: "MS-DR", category: "Managed Services", description: "DR drills, RTO/RPO assurance, automated failover and business continuity", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "SLA-Based Managed Network Services", sku: "MS-SLA", category: "Managed Services", description: "Guaranteed uptime, MTTR metrics, and committed end-to-end network SLAs", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },

  // D. Staffing and Resource Management
  { id: id(), name: "Telecom Field Engineers Staffing", sku: "STF-TELFE", category: "Staffing and Resource Management", description: "Experienced field telecom engineers deployed on contract basis", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "RF / Drive Test Engineers", sku: "STF-RF", category: "Staffing and Resource Management", description: "Skilled radio frequency engineers and drive test technicians", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Network Engineers (L1 / L2 / L3)", sku: "STF-NETENG", category: "Staffing and Resource Management", description: "Certified routing, switching, and firewall engineers", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "IT Support Engineers", sku: "STF-ITENG", category: "Staffing and Resource Management", description: "Onsite and remote desktop engineers and systems administrators", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Project Managers / Coordinators", sku: "STF-PM", category: "Staffing and Resource Management", description: "PMP-certified managers and rollout coordinators for infrastructure projects", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Tower Technicians & Riggers", sku: "STF-RIGGER", category: "Staffing and Resource Management", description: "Certified climbing riggers for antenna mounting and tower work", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Optical Fiber Technicians", sku: "STF-OFCTECH", category: "Staffing and Resource Management", description: "Splicing, OTDR testing, and route maintenance specialists", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Software Developers (On-Demand)", sku: "STF-DEV", category: "Staffing and Resource Management", description: "Full-stack, frontend, and backend contract developer placement", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Database & Cloud Administrators", sku: "STF-DBADMIN", category: "Staffing and Resource Management", description: "Cloud architects, DevOps engineers, and database administrators", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Dedicated Resource Deployment (Long-Term)", sku: "STF-DEDICATED", category: "Staffing and Resource Management", description: "Long-term dedicated manpower augmentation and management", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Short-Term Project-Based Staffing", sku: "STF-SHORTTERM", category: "Staffing and Resource Management", description: "Rapid surge staffing for specific milestones and deadlines", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },

  // E. Project Management & Professional Services
  { id: id(), name: "End-to-End Telecom Project Management", sku: "PM-E2ETEL", category: "Project Management & Professional Services", description: "Turnkey project management from site acquisition to handover", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "IT Infrastructure Project Management", sku: "PM-E2EIT", category: "Project Management & Professional Services", description: "Turnkey office IT, data center, and campus project management", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Network Audit & Assessment", sku: "PM-NETAUDIT", category: "Project Management & Professional Services", description: "Vulnerability, performance, capacity, and architectural gap audits", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Quality Assurance & Quality Control (QA/QC)", sku: "PM-QAQC", category: "Project Management & Professional Services", description: "Third-party installation quality checks, snagging, and acceptance testing", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Vendor Management Services", sku: "PM-VENDOR", category: "Project Management & Professional Services", description: "OEM evaluation, contract negotiation, and subcontractor oversight", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Regulatory Compliance & Permitting", sku: "PM-REG", category: "Project Management & Professional Services", description: "Liaising with civic authorities, RoW permissions, and statutory approvals", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
  { id: id(), name: "Technical Consulting & Advisory", sku: "PM-CONSULT", category: "Project Management & Professional Services", description: "Strategic technology roadmap, RFPs, and solution architecture design", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },

  // F. Other / Custom Product or Service
  { id: id(), name: "Other / Custom Product or Service", sku: "CUST-OTHER", category: "Other / Custom Product or Service", description: "Custom product or service requirement specified by client", unit_rate: 0, currency: "INR", tax_rate: 18, is_active: true, created_at: now() },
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

// Zero-state initial business data
export const customers: Customer[] = [];
export const leads: Lead[] = [];
export const leadActivities: LeadActivity[] = [];
export const leadNotes: LeadNote[] = [];
export const followUps: FollowUp[] = [];
export const opportunities: Opportunity[] = [];
export const quotations: Quotation[] = [];
export const quotationItems: QuotationItem[] = [];
export const sales: SaleRecord[] = [];
export const tasks: TaskItem[] = [];
export const notifications: AppNotification[] = [];
export const auditLogs: AuditLog[] = [];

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
