// Hand-written types mirroring supabase/migrations/0001_init.sql
// (Run `supabase gen types typescript` against your live project for full codegen.)

export type AppRole = "admin" | "sales_manager" | "sales_executive";
export type LeadPriority = "low" | "medium" | "high" | "urgent";
export type LeadStatus = "open" | "won" | "lost" | "archived";
export type ActivityType =
  | "call" | "email" | "meeting" | "whatsapp" | "status_change" | "quotation_sent"
  | "note_added" | "task_completed" | "lead_reassigned" | "deal_won" | "deal_lost" | "lead_created";
export type FollowUpMethod = "call" | "email" | "whatsapp" | "meeting" | "other";
export type FollowUpStatus = "scheduled" | "completed" | "missed" | "cancelled";
export type QuotationStatus = "draft" | "sent" | "viewed" | "accepted" | "rejected" | "expired";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "not_required";
export type TaskStatus = "todo" | "in_progress" | "completed" | "overdue";
export type NotificationType =
  | "lead_assigned" | "lead_reassigned" | "follow_up_due" | "follow_up_overdue"
  | "high_value_lead" | "quotation_expiring" | "opportunity_closing_soon"
  | "deal_won" | "deal_lost" | "task_assigned";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: AppRole;
  manager_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeadSource {
  id: string;
  name: string;
  is_system: boolean;
  is_active: boolean;
  created_at: string;
}

export interface PipelineStage {
  id: string;
  key: string;
  label: string;
  position: number;
  color: string;
  is_won: boolean;
  is_lost: boolean;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string | null;
  category?: string | null;
  description: string | null;
  unit_rate: number;
  currency: string;
  tax_rate: number;
  is_active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  customer_code: string | null;
  company_name: string;
  primary_contact_name: string;
  designation: string | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  billing_address: string | null;
  account_owner_id: string | null;
  total_revenue: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  account_owner?: Profile | null;
}

export interface Lead {
  id: string;
  lead_code: string | null;
  customer_name: string;
  company_name: string | null;
  designation: string | null;
  phone: string | null;
  alternate_phone: string | null;
  email: string | null;
  location: string | null;
  lead_source_id: string | null;
  product_id: string | null;
  custom_product_name?: string | null;
  requirement: string | null;
  estimated_deal_value: number | null;
  budget: number | null;
  priority: LeadPriority;
  lead_score: number;
  assigned_to: string | null;
  stage_id: string | null;
  probability: number;
  expected_closing_date: string | null;
  last_interaction_at: string | null;
  next_follow_up_at: string | null;
  notes: string | null;
  quotation_value: number | null;
  status: LeadStatus;
  actual_sales_value: number | null;
  lost_reason: string | null;
  lost_category?: string | null;
  lost_competitor: string | null;
  customer_id: string | null;
  created_by: string | null;
  updated_by: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  // joined
  assigned_profile?: Profile | null;
  stage?: PipelineStage | null;
  source?: LeadSource | null;
  product?: Product | null;
  products?: Product[];
  product_ids?: string[];
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  type: ActivityType;
  summary: string;
  details: Record<string, unknown> | null;
  created_by: string | null;
  created_at: string;
  actor?: Profile | null;
}

export interface LeadNote {
  id: string;
  lead_id: string;
  body: string;
  created_by: string | null;
  created_at: string;
  actor?: Profile | null;
}

export interface FollowUp {
  id: string;
  lead_id: string | null;
  customer_id: string | null;
  owner_id: string | null;
  method: FollowUpMethod;
  scheduled_at: string;
  status: FollowUpStatus;
  priority: LeadPriority;
  previous_interaction: string | null;
  next_action: string | null;
  result: string | null;
  notes: string | null;
  completed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  lead?: Lead | null;
  owner?: Profile | null;
}

export interface Opportunity {
  id: string;
  opportunity_code: string | null;
  lead_id: string | null;
  customer_id: string | null;
  deal_name: string;
  expected_value: number;
  probability: number;
  expected_closing_date: string | null;
  product_id: string | null;
  custom_product_name?: string | null;
  salesperson_id: string | null;
  stage_id: string | null;
  competitor: string | null;
  notes: string | null;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
  stage?: PipelineStage | null;
  salesperson?: Profile | null;
  product?: Product | null;
}

export interface Quotation {
  id: string;
  quote_number: string | null;
  version: number;
  parent_quotation_id: string | null;
  lead_id: string | null;
  customer_id: string | null;
  billing_address: string | null;
  contact_person: string | null;
  validity_date: string | null;
  payment_terms: string | null;
  notes: string | null;
  custom_product_name?: string | null;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  grand_total: number;
  currency: string;
  status: QuotationStatus;
  approval_status: ApprovalStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  items?: QuotationItem[];
  lead?: Lead | null;
  customer?: Customer | null;
}

export interface LeadProduct {
  id: string;
  lead_id: string;
  product_id: string | null;
  custom_product_name: string | null;
  created_at: string;
  product?: Product | null;
}

export interface QuotationItem {
  id: string;
  quotation_id: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_rate: number;
  discount_percent: number;
  tax_percent: number;
  line_total: number;
  position: number;
}

export interface SaleRecord {
  id: string;
  lead_id: string | null;
  opportunity_id: string | null;
  customer_id: string | null;
  quotation_id: string | null;
  salesperson_id: string | null;
  amount: number;
  closed_at: string;
  notes: string | null;
  created_at: string;
}

export interface TaskItem {
  id: string;
  title: string;
  assigned_to: string | null;
  priority: LeadPriority;
  due_date: string | null;
  status: TaskStatus;
  lead_id: string | null;
  customer_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  assignee?: Profile | null;
}

export interface AppNotification {
  id: string;
  recipient_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
  actor?: Profile | null;
}
