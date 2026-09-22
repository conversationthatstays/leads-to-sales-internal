-- ============================================================================
-- Lead-to-Sales Management Platform — Initial Schema
-- ============================================================================
-- Conventions:
--   * every table has id uuid pk default gen_random_uuid()
--   * created_at / updated_at timestamptz, auto-maintained by trigger
--   * soft references to auth.users via profiles.id = auth.users.id
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- updated_at trigger helper
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ----------------------------------------------------------------------------
-- ROLES
-- ----------------------------------------------------------------------------
create type app_role as enum ('admin', 'sales_manager', 'sales_executive');

-- ----------------------------------------------------------------------------
-- PROFILES  (1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  avatar_url text,
  role app_role not null default 'sales_executive',
  manager_id uuid references profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

create index idx_profiles_manager on profiles(manager_id);
create index idx_profiles_role on profiles(role);

-- Auto-create a profile row whenever a new auth user signs up
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::app_role, 'sales_executive')
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ----------------------------------------------------------------------------
-- LEAD SOURCES
-- ----------------------------------------------------------------------------
create table lead_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- PIPELINE STAGES  (configurable, ordered)
-- ----------------------------------------------------------------------------
create table pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,          -- stable machine key e.g. 'qualified'
  label text not null,               -- display label
  position int not null,             -- sort order
  color text not null default '#2563EB',
  is_won boolean not null default false,
  is_lost boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- PRODUCTS / SERVICES
-- ----------------------------------------------------------------------------
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text,
  description text,
  unit_rate numeric(14,2) not null default 0,
  currency text not null default 'INR',
  tax_rate numeric(5,2) not null default 18,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- CUSTOMERS
-- ----------------------------------------------------------------------------
create table customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text unique,
  company_name text not null,
  primary_contact_name text not null,
  designation text,
  phone text,
  email text,
  location text,
  billing_address text,
  account_owner_id uuid references profiles(id) on delete set null,
  total_revenue numeric(14,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_customers_updated_at before update on customers
  for each row execute function set_updated_at();
create index idx_customers_owner on customers(account_owner_id);

-- ----------------------------------------------------------------------------
-- LEADS
-- ----------------------------------------------------------------------------
create type lead_priority as enum ('low', 'medium', 'high', 'urgent');
create type lead_status as enum ('open', 'won', 'lost', 'archived');

create table leads (
  id uuid primary key default gen_random_uuid(),
  lead_code text unique,
  customer_name text not null,
  company_name text,
  designation text,
  phone text,
  alternate_phone text,
  email text,
  location text,
  lead_source_id uuid references lead_sources(id) on delete set null,
  product_id uuid references products(id) on delete set null,
  requirement text,
  estimated_deal_value numeric(14,2) default 0,
  budget numeric(14,2),
  priority lead_priority not null default 'medium',
  lead_score int not null default 0 check (lead_score between 0 and 100),
  assigned_to uuid references profiles(id) on delete set null,
  stage_id uuid references pipeline_stages(id) on delete set null,
  probability int not null default 10 check (probability between 0 and 100),
  expected_closing_date date,
  last_interaction_at timestamptz,
  next_follow_up_at timestamptz,
  notes text,
  quotation_value numeric(14,2),
  status lead_status not null default 'open',
  actual_sales_value numeric(14,2),
  lost_reason text,
  lost_competitor text,
  customer_id uuid references customers(id) on delete set null,
  created_by uuid references profiles(id) on delete set null,
  updated_by uuid references profiles(id) on delete set null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_leads_updated_at before update on leads
  for each row execute function set_updated_at();

create index idx_leads_assigned on leads(assigned_to);
create index idx_leads_stage on leads(stage_id);
create index idx_leads_source on leads(lead_source_id);
create index idx_leads_status on leads(status);
create index idx_leads_priority on leads(priority);
create index idx_leads_next_follow_up on leads(next_follow_up_at);
create index idx_leads_phone on leads(phone);
create index idx_leads_email on leads(email);
create index idx_leads_company on leads(company_name);

-- Auto lead_code LEAD-000123
create sequence if not exists lead_code_seq;
create or replace function set_lead_code()
returns trigger as $$
begin
  if new.lead_code is null then
    new.lead_code := 'LEAD-' || lpad(nextval('lead_code_seq')::text, 6, '0');
  end if;
  return new;
end;
$$ language plpgsql;
create trigger trg_leads_code before insert on leads
  for each row execute function set_lead_code();

-- ----------------------------------------------------------------------------
-- LEAD ASSIGNMENTS (history of reassignment)
-- ----------------------------------------------------------------------------
create table lead_assignments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  assigned_from uuid references profiles(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  assigned_by uuid references profiles(id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);
create index idx_lead_assignments_lead on lead_assignments(lead_id);

-- ----------------------------------------------------------------------------
-- LEAD ACTIVITIES  (timeline: call/email/meeting/status change/etc.)
-- ----------------------------------------------------------------------------
create type activity_type as enum (
  'call', 'email', 'meeting', 'whatsapp', 'status_change', 'quotation_sent',
  'note_added', 'task_completed', 'lead_reassigned', 'deal_won', 'deal_lost', 'lead_created'
);

create table lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  type activity_type not null,
  summary text not null,
  details jsonb,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_lead_activities_lead on lead_activities(lead_id, created_at desc);

-- ----------------------------------------------------------------------------
-- LEAD NOTES
-- ----------------------------------------------------------------------------
create table lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  body text not null,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_lead_notes_lead on lead_notes(lead_id);

-- ----------------------------------------------------------------------------
-- FOLLOW UPS
-- ----------------------------------------------------------------------------
create type follow_up_method as enum ('call', 'email', 'whatsapp', 'meeting', 'other');
create type follow_up_status as enum ('scheduled', 'completed', 'missed', 'cancelled');

create table follow_ups (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  method follow_up_method not null default 'call',
  scheduled_at timestamptz not null,
  status follow_up_status not null default 'scheduled',
  priority lead_priority not null default 'medium',
  previous_interaction text,
  next_action text,
  result text,
  notes text,
  completed_at timestamptz,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_follow_ups_updated_at before update on follow_ups
  for each row execute function set_updated_at();
create index idx_follow_ups_lead on follow_ups(lead_id);
create index idx_follow_ups_owner on follow_ups(owner_id);
create index idx_follow_ups_scheduled on follow_ups(scheduled_at);
create index idx_follow_ups_status on follow_ups(status);

-- ----------------------------------------------------------------------------
-- OPPORTUNITIES
-- ----------------------------------------------------------------------------
create table opportunities (
  id uuid primary key default gen_random_uuid(),
  opportunity_code text unique,
  lead_id uuid references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  deal_name text not null,
  expected_value numeric(14,2) not null default 0,
  probability int not null default 20 check (probability between 0 and 100),
  expected_closing_date date,
  product_id uuid references products(id) on delete set null,
  salesperson_id uuid references profiles(id) on delete set null,
  stage_id uuid references pipeline_stages(id) on delete set null,
  competitor text,
  notes text,
  status lead_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_opportunities_updated_at before update on opportunities
  for each row execute function set_updated_at();
create index idx_opportunities_salesperson on opportunities(salesperson_id);
create index idx_opportunities_stage on opportunities(stage_id);
create index idx_opportunities_lead on opportunities(lead_id);

create sequence if not exists opportunity_code_seq;
create or replace function set_opportunity_code()
returns trigger as $$
begin
  if new.opportunity_code is null then
    new.opportunity_code := 'OPP-' || lpad(nextval('opportunity_code_seq')::text, 6, '0');
  end if;
  return new;
end;
$$ language plpgsql;
create trigger trg_opportunities_code before insert on opportunities
  for each row execute function set_opportunity_code();

-- ----------------------------------------------------------------------------
-- QUOTATIONS
-- ----------------------------------------------------------------------------
create type quotation_status as enum ('draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired');
create type approval_status as enum ('pending', 'approved', 'rejected', 'not_required');

create table quotations (
  id uuid primary key default gen_random_uuid(),
  quote_number text unique,
  version int not null default 1,
  parent_quotation_id uuid references quotations(id) on delete set null,
  lead_id uuid references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  billing_address text,
  contact_person text,
  validity_date date,
  payment_terms text,
  notes text,
  subtotal numeric(14,2) not null default 0,
  discount_total numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  grand_total numeric(14,2) not null default 0,
  currency text not null default 'INR',
  status quotation_status not null default 'draft',
  approval_status approval_status not null default 'not_required',
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_quotations_updated_at before update on quotations
  for each row execute function set_updated_at();
create index idx_quotations_lead on quotations(lead_id);
create index idx_quotations_customer on quotations(customer_id);

create sequence if not exists quote_number_seq;
create or replace function set_quote_number()
returns trigger as $$
begin
  if new.quote_number is null then
    new.quote_number := 'QT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('quote_number_seq')::text, 5, '0');
  end if;
  return new;
end;
$$ language plpgsql;
create trigger trg_quotations_number before insert on quotations
  for each row execute function set_quote_number();

create table quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references quotations(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_rate numeric(14,2) not null default 0,
  discount_percent numeric(5,2) not null default 0,
  tax_percent numeric(5,2) not null default 18,
  line_total numeric(14,2) not null default 0,
  position int not null default 0
);
create index idx_quotation_items_quotation on quotation_items(quotation_id);

-- ----------------------------------------------------------------------------
-- SALES  (won deals -> revenue ledger)
-- ----------------------------------------------------------------------------
create table sales (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  opportunity_id uuid references opportunities(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  quotation_id uuid references quotations(id) on delete set null,
  salesperson_id uuid references profiles(id) on delete set null,
  amount numeric(14,2) not null default 0,
  closed_at date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);
create index idx_sales_customer on sales(customer_id);
create index idx_sales_salesperson on sales(salesperson_id);
create index idx_sales_closed_at on sales(closed_at);

-- ----------------------------------------------------------------------------
-- TASKS
-- ----------------------------------------------------------------------------
create type task_status as enum ('todo', 'in_progress', 'completed', 'overdue');

create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  assigned_to uuid references profiles(id) on delete set null,
  priority lead_priority not null default 'medium',
  due_date timestamptz,
  status task_status not null default 'todo',
  lead_id uuid references leads(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  notes text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_tasks_updated_at before update on tasks
  for each row execute function set_updated_at();
create index idx_tasks_assigned on tasks(assigned_to);
create index idx_tasks_status on tasks(status);
create index idx_tasks_due on tasks(due_date);

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS
-- ----------------------------------------------------------------------------
create type notification_type as enum (
  'lead_assigned', 'lead_reassigned', 'follow_up_due', 'follow_up_overdue',
  'high_value_lead', 'quotation_expiring', 'opportunity_closing_soon',
  'deal_won', 'deal_lost', 'task_assigned'
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id) on delete cascade,
  type notification_type not null,
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_notifications_recipient on notifications(recipient_id, is_read);

-- ----------------------------------------------------------------------------
-- DOCUMENTS  (metadata for Supabase Storage objects)
-- ----------------------------------------------------------------------------
create table documents (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  quotation_id uuid references quotations(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  file_type text,
  file_size int,
  uploaded_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_documents_lead on documents(lead_id);
create index idx_documents_customer on documents(customer_id);

-- ----------------------------------------------------------------------------
-- AUDIT LOGS
-- ----------------------------------------------------------------------------
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
create index idx_audit_logs_entity on audit_logs(entity_type, entity_id);
create index idx_audit_logs_actor on audit_logs(actor_id);
create index idx_audit_logs_created on audit_logs(created_at desc);

-- ----------------------------------------------------------------------------
-- SETTINGS  (single-row-per-key key/value store)
-- ----------------------------------------------------------------------------
create table settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

alter table profiles enable row level security;
alter table lead_sources enable row level security;
alter table pipeline_stages enable row level security;
alter table products enable row level security;
alter table customers enable row level security;
alter table leads enable row level security;
alter table lead_assignments enable row level security;
alter table lead_activities enable row level security;
alter table lead_notes enable row level security;
alter table follow_ups enable row level security;
alter table opportunities enable row level security;
alter table quotations enable row level security;
alter table quotation_items enable row level security;
alter table sales enable row level security;
alter table tasks enable row level security;
alter table notifications enable row level security;
alter table documents enable row level security;
alter table audit_logs enable row level security;
alter table settings enable row level security;

-- Helper functions (security definer to avoid RLS recursion on profiles)
create or replace function auth_role()
returns app_role as $$
  select role from public.profiles where id = auth.uid();
$$ language sql stable security definer set search_path = public;

create or replace function is_admin()
returns boolean as $$
  select auth_role() = 'admin';
$$ language sql stable security definer set search_path = public;

create or replace function is_manager_or_admin()
returns boolean as $$
  select auth_role() in ('admin', 'sales_manager');
$$ language sql stable security definer set search_path = public;

-- team = self + everyone whose manager_id = current user (one level, managers see their reports)
create or replace function is_in_my_team(target_user uuid)
returns boolean as $$
  select target_user = auth.uid()
     or exists (
       select 1 from public.profiles p
       where p.id = target_user and p.manager_id = auth.uid()
     );
$$ language sql stable security definer set search_path = public;

-- PROFILES: everyone can read profiles (needed for assignment dropdowns); only admin manages
create policy profiles_select_all on profiles for select using (true);
create policy profiles_insert_admin on profiles for insert with check (is_admin());
create policy profiles_update_self_or_admin on profiles for update
  using (id = auth.uid() or is_admin());
create policy profiles_delete_admin on profiles for delete using (is_admin());

-- REFERENCE DATA: readable by all authenticated users, writable by admin
create policy lead_sources_select on lead_sources for select using (auth.uid() is not null);
create policy lead_sources_write on lead_sources for all using (is_admin()) with check (is_admin());

create policy pipeline_stages_select on pipeline_stages for select using (auth.uid() is not null);
create policy pipeline_stages_write on pipeline_stages for all using (is_admin()) with check (is_admin());

create policy products_select on products for select using (auth.uid() is not null);
create policy products_write on products for all using (is_admin()) with check (is_admin());

create policy settings_select on settings for select using (auth.uid() is not null);
create policy settings_write on settings for all using (is_admin()) with check (is_admin());

-- CUSTOMERS: admin/manager see all, executive sees customers they own
create policy customers_select on customers for select using (
  is_manager_or_admin() or account_owner_id = auth.uid()
);
create policy customers_insert on customers for insert with check (auth.uid() is not null);
create policy customers_update on customers for update using (
  is_manager_or_admin() or account_owner_id = auth.uid()
);
create policy customers_delete on customers for delete using (is_admin());

-- LEADS: admin/manager see all, executive sees only assigned leads (or self-created)
create policy leads_select on leads for select using (
  is_manager_or_admin() or assigned_to = auth.uid() or created_by = auth.uid()
);
create policy leads_insert on leads for insert with check (auth.uid() is not null);
create policy leads_update on leads for update using (
  is_manager_or_admin() or assigned_to = auth.uid() or created_by = auth.uid()
);
create policy leads_delete on leads for delete using (is_manager_or_admin());

-- LEAD ASSIGNMENTS
create policy lead_assignments_select on lead_assignments for select using (
  is_manager_or_admin() or assigned_to = auth.uid() or assigned_from = auth.uid()
);
create policy lead_assignments_insert on lead_assignments for insert with check (is_manager_or_admin());

-- LEAD ACTIVITIES / NOTES: follow the parent lead's visibility
create policy lead_activities_select on lead_activities for select using (
  exists (select 1 from leads l where l.id = lead_id and (
    is_manager_or_admin() or l.assigned_to = auth.uid() or l.created_by = auth.uid()
  ))
);
create policy lead_activities_insert on lead_activities for insert with check (auth.uid() is not null);

create policy lead_notes_select on lead_notes for select using (
  exists (select 1 from leads l where l.id = lead_id and (
    is_manager_or_admin() or l.assigned_to = auth.uid() or l.created_by = auth.uid()
  ))
);
create policy lead_notes_insert on lead_notes for insert with check (auth.uid() is not null);

-- FOLLOW UPS
create policy follow_ups_select on follow_ups for select using (
  is_manager_or_admin() or owner_id = auth.uid()
);
create policy follow_ups_insert on follow_ups for insert with check (auth.uid() is not null);
create policy follow_ups_update on follow_ups for update using (
  is_manager_or_admin() or owner_id = auth.uid()
);
create policy follow_ups_delete on follow_ups for delete using (
  is_manager_or_admin() or owner_id = auth.uid()
);

-- OPPORTUNITIES
create policy opportunities_select on opportunities for select using (
  is_manager_or_admin() or salesperson_id = auth.uid()
);
create policy opportunities_insert on opportunities for insert with check (auth.uid() is not null);
create policy opportunities_update on opportunities for update using (
  is_manager_or_admin() or salesperson_id = auth.uid()
);
create policy opportunities_delete on opportunities for delete using (is_manager_or_admin());

-- QUOTATIONS
create policy quotations_select on quotations for select using (
  is_manager_or_admin() or created_by = auth.uid()
);
create policy quotations_insert on quotations for insert with check (auth.uid() is not null);
create policy quotations_update on quotations for update using (
  is_manager_or_admin() or created_by = auth.uid()
);
create policy quotations_delete on quotations for delete using (is_manager_or_admin());

create policy quotation_items_select on quotation_items for select using (
  exists (select 1 from quotations q where q.id = quotation_id and (
    is_manager_or_admin() or q.created_by = auth.uid()
  ))
);
create policy quotation_items_write on quotation_items for all using (
  exists (select 1 from quotations q where q.id = quotation_id and (
    is_manager_or_admin() or q.created_by = auth.uid()
  ))
) with check (auth.uid() is not null);

-- SALES
create policy sales_select on sales for select using (
  is_manager_or_admin() or salesperson_id = auth.uid()
);
create policy sales_insert on sales for insert with check (auth.uid() is not null);

-- TASKS
create policy tasks_select on tasks for select using (
  is_manager_or_admin() or assigned_to = auth.uid() or created_by = auth.uid()
);
create policy tasks_insert on tasks for insert with check (auth.uid() is not null);
create policy tasks_update on tasks for update using (
  is_manager_or_admin() or assigned_to = auth.uid() or created_by = auth.uid()
);
create policy tasks_delete on tasks for delete using (
  is_manager_or_admin() or assigned_to = auth.uid() or created_by = auth.uid()
);

-- NOTIFICATIONS: only visible to the recipient
create policy notifications_select on notifications for select using (recipient_id = auth.uid());
create policy notifications_update on notifications for update using (recipient_id = auth.uid());
create policy notifications_insert on notifications for insert with check (auth.uid() is not null);

-- DOCUMENTS
create policy documents_select on documents for select using (auth.uid() is not null);
create policy documents_insert on documents for insert with check (auth.uid() is not null);
create policy documents_delete on documents for delete using (
  is_manager_or_admin() or uploaded_by = auth.uid()
);

-- AUDIT LOGS: admin & managers only
create policy audit_logs_select on audit_logs for select using (is_manager_or_admin());
create policy audit_logs_insert on audit_logs for insert with check (auth.uid() is not null);

-- ============================================================================
-- REALTIME
-- ============================================================================
alter publication supabase_realtime add table leads;
alter publication supabase_realtime add table notifications;
alter publication supabase_realtime add table follow_ups;
alter publication supabase_realtime add table opportunities;
