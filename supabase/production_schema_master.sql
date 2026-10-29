-- ============================================================================
-- Pipeline OS — Master Production Database Schema
-- Run this script in the Supabase SQL Editor for your project
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS & HELPER FUNCTIONS
-- ----------------------------------------------------------------------------
do $$ begin
  create type app_role as enum ('admin', 'sales_manager', 'sales_executive');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type lead_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type lead_status as enum ('open', 'won', 'lost', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type task_priority as enum ('low', 'medium', 'high');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type task_status as enum ('pending', 'completed', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type quotation_status as enum ('draft', 'sent', 'accepted', 'rejected', 'expired');
exception when duplicate_object then null;
end $$;

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ----------------------------------------------------------------------------
-- 2. CORE TABLES
-- ----------------------------------------------------------------------------

-- PROFILES (1:1 with auth.users)
create table if not exists profiles (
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

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

create index if not exists idx_profiles_manager on profiles(manager_id);
create index if not exists idx_profiles_role on profiles(role);

-- Auto-create profile on signup (First user is automatically an admin)
create or replace function handle_new_user()
returns trigger as $$
declare
  is_first boolean;
  assigned_role app_role;
begin
  select not exists (select 1 from public.profiles) into is_first;

  if is_first then
    assigned_role := 'admin';
  else
    assigned_role := coalesce((new.raw_user_meta_data->>'role')::app_role, 'admin');
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    assigned_role
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- LEAD SOURCES
create table if not exists lead_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- PIPELINE STAGES
create table if not exists pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  position int not null,
  color text not null default '#2563EB',
  is_won boolean not null default false,
  is_lost boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- PRODUCTS & SERVICES
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text,
  category text,
  description text,
  unit_rate numeric(14,2) not null default 0,
  currency text not null default 'INR',
  tax_rate numeric(5,2) not null default 18,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table products add column if not exists category text;

-- CUSTOMERS
create table if not exists customers (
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

drop trigger if exists trg_customers_updated_at on customers;
create trigger trg_customers_updated_at before update on customers
  for each row execute function set_updated_at();

create index if not exists idx_customers_owner on customers(account_owner_id);

create sequence if not exists customer_code_seq;
create or replace function set_customer_code()
returns trigger as $$
begin
  if new.customer_code is null then
    new.customer_code := 'CUST-' || lpad(nextval('customer_code_seq')::text, 6, '0');
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_customers_code on customers;
create trigger trg_customers_code before insert on customers
  for each row execute function set_customer_code();

-- LEADS
create table if not exists leads (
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
  custom_product_name text,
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
alter table leads add column if not exists custom_product_name text;

drop trigger if exists trg_leads_updated_at on leads;
create trigger trg_leads_updated_at before update on leads
  for each row execute function set_updated_at();

create index if not exists idx_leads_assigned on leads(assigned_to);
create index if not exists idx_leads_stage on leads(stage_id);
create index if not exists idx_leads_source on leads(lead_source_id);
create index if not exists idx_leads_status on leads(status);
create index if not exists idx_leads_priority on leads(priority);
create index if not exists idx_leads_next_follow_up on leads(next_follow_up_at);
create index if not exists idx_leads_company on leads(company_name);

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

drop trigger if exists trg_leads_code on leads;
create trigger trg_leads_code before insert on leads
  for each row execute function set_lead_code();

-- LEAD PRODUCTS JOIN TABLE
create table if not exists lead_products (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  custom_product_name text,
  created_at timestamptz not null default now()
);
create index if not exists idx_lead_products_lead on lead_products(lead_id);
create index if not exists idx_lead_products_product on lead_products(product_id);

-- LEAD NOTES
create table if not exists lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_lead_notes_lead on lead_notes(lead_id);

-- LEAD ACTIVITIES
create table if not exists lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  type text not null,
  summary text not null,
  details jsonb,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_lead_activities_lead on lead_activities(lead_id);

-- FOLLOW UPS
create table if not exists follow_ups (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  assigned_to uuid references profiles(id) on delete set null,
  scheduled_at timestamptz not null,
  channel text not null default 'call',
  agenda text,
  is_completed boolean not null default false,
  completed_at timestamptz,
  completion_notes text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_follow_ups_updated_at on follow_ups;
create trigger trg_follow_ups_updated_at before update on follow_ups
  for each row execute function set_updated_at();

create index if not exists idx_follow_ups_lead on follow_ups(lead_id);
create index if not exists idx_follow_ups_assigned on follow_ups(assigned_to);
create index if not exists idx_follow_ups_sched on follow_ups(scheduled_at);

-- OPPORTUNITIES
create table if not exists opportunities (
  id uuid primary key default gen_random_uuid(),
  opportunity_code text unique,
  lead_id uuid unique references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  title text not null,
  stage_id uuid references pipeline_stages(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  deal_value numeric(14,2) not null default 0,
  custom_product_name text,
  probability int not null default 20 check (probability between 0 and 100),
  expected_closing_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table opportunities add column if not exists custom_product_name text;

drop trigger if exists trg_opportunities_updated_at on opportunities;
create trigger trg_opportunities_updated_at before update on opportunities
  for each row execute function set_updated_at();

create index if not exists idx_opps_customer on opportunities(customer_id);
create index if not exists idx_opps_stage on opportunities(stage_id);

create sequence if not exists opp_code_seq;
create or replace function set_opp_code()
returns trigger as $$
begin
  if new.opportunity_code is null then
    new.opportunity_code := 'OPP-' || lpad(nextval('opp_code_seq')::text, 6, '0');
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_opps_code on opportunities;
create trigger trg_opps_code before insert on opportunities
  for each row execute function set_opp_code();

-- QUOTATIONS
create table if not exists quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_number text unique,
  lead_id uuid references leads(id) on delete set null,
  opportunity_id uuid references opportunities(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  issued_by uuid references profiles(id) on delete set null,
  status quotation_status not null default 'draft',
  subtotal numeric(14,2) not null default 0,
  tax_amount numeric(14,2) not null default 0,
  discount_amount numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null default 0,
  custom_product_name text,
  terms_and_conditions text,
  notes text,
  valid_until date,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table quotations add column if not exists custom_product_name text;

drop trigger if exists trg_quotations_updated_at on quotations;
create trigger trg_quotations_updated_at before update on quotations
  for each row execute function set_updated_at();

create sequence if not exists quote_code_seq;
create or replace function set_quote_code()
returns trigger as $$
begin
  if new.quotation_number is null then
    new.quotation_number := 'QT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('quote_code_seq')::text, 5, '0');
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_quotations_code on quotations;
create trigger trg_quotations_code before insert on quotations
  for each row execute function set_quote_code();

-- QUOTATION ITEMS
create table if not exists quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references quotations(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  item_description text not null,
  quantity numeric(10,2) not null default 1,
  unit_price numeric(14,2) not null default 0,
  discount_percent numeric(5,2) not null default 0,
  tax_rate numeric(5,2) not null default 18,
  line_total numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_quotation_items_q on quotation_items(quotation_id);

-- SALES RECORDS (CLOSED WON)
create table if not exists sales_records (
  id uuid primary key default gen_random_uuid(),
  sale_code text unique,
  lead_id uuid references leads(id) on delete set null,
  opportunity_id uuid references opportunities(id) on delete set null,
  customer_id uuid not null references customers(id) on delete cascade,
  closed_by uuid references profiles(id) on delete set null,
  final_deal_value numeric(14,2) not null,
  closed_at timestamptz not null default now(),
  remarks text,
  created_at timestamptz not null default now()
);

create sequence if not exists sale_code_seq;
create or replace function set_sale_code()
returns trigger as $$
begin
  if new.sale_code is null then
    new.sale_code := 'SALE-' || lpad(nextval('sale_code_seq')::text, 6, '0');
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_sales_code on sales_records;
create trigger trg_sales_code before insert on sales_records
  for each row execute function set_sale_code();

-- TASKS
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  lead_id uuid references leads(id) on delete set null,
  assigned_to uuid references profiles(id) on delete set null,
  created_by uuid references profiles(id) on delete set null,
  due_date date,
  priority task_priority not null default 'medium',
  status task_status not null default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_tasks_updated_at on tasks;
create trigger trg_tasks_updated_at before update on tasks
  for each row execute function set_updated_at();

-- NOTIFICATIONS
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_recipient on notifications(recipient_id);

-- AUDIT LOGS
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_entity on audit_logs(entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table profiles enable row level security;
alter table lead_sources enable row level security;
alter table pipeline_stages enable row level security;
alter table products enable row level security;
alter table customers enable row level security;
alter table leads enable row level security;
alter table lead_products enable row level security;
alter table lead_notes enable row level security;
alter table lead_activities enable row level security;
alter table follow_ups enable row level security;
alter table opportunities enable row level security;
alter table quotations enable row level security;
alter table quotation_items enable row level security;
alter table sales_records enable row level security;
alter table tasks enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;

-- Helper to check user role
create or replace function get_current_user_role()
returns app_role as $$
  select role from public.profiles where id = auth.uid();
$$ language sql stable security definer;

-- Profiles: Authenticated users can read active profiles; Users can update own profile; Admins full control
drop policy if exists "Profiles visible to authenticated" on profiles;
create policy "Profiles visible to authenticated" on profiles for select to authenticated using (true);

drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile" on profiles for update to authenticated using (auth.uid() = id);

drop policy if exists "Admins can manage profiles" on profiles;
create policy "Admins can manage profiles" on profiles for all to authenticated using (get_current_user_role() = 'admin');

-- Reference data: Everyone authenticated can read; Admin can modify
drop policy if exists "Lead sources readable" on lead_sources;
create policy "Lead sources readable" on lead_sources for select to authenticated using (true);
drop policy if exists "Lead sources admin" on lead_sources;
create policy "Lead sources admin" on lead_sources for all to authenticated using (get_current_user_role() = 'admin');

drop policy if exists "Stages readable" on pipeline_stages;
create policy "Stages readable" on pipeline_stages for select to authenticated using (true);
drop policy if exists "Stages admin" on pipeline_stages;
create policy "Stages admin" on pipeline_stages for all to authenticated using (get_current_user_role() = 'admin');

drop policy if exists "Products readable" on products;
create policy "Products readable" on products for select to authenticated using (true);
drop policy if exists "Products admin" on products;
create policy "Products admin" on products for all to authenticated using (get_current_user_role() = 'admin');

-- Leads, Customers, Opps, Quotes: Authenticated team access
drop policy if exists "Leads full access for authenticated" on leads;
create policy "Leads full access for authenticated" on leads for all to authenticated using (true) with check (true);

drop policy if exists "Customers full access for authenticated" on customers;
create policy "Customers full access for authenticated" on customers for all to authenticated using (true) with check (true);

drop policy if exists "Opportunities full access" on opportunities;
create policy "Opportunities full access" on opportunities for all to authenticated using (true) with check (true);

drop policy if exists "Quotations full access" on quotations;
create policy "Quotations full access" on quotations for all to authenticated using (true) with check (true);

drop policy if exists "Quotation items full access" on quotation_items;
create policy "Quotation items full access" on quotation_items for all to authenticated using (true) with check (true);

drop policy if exists "Lead products full access" on lead_products;
create policy "Lead products full access" on lead_products for all to authenticated using (true) with check (true);

drop policy if exists "Lead notes full access" on lead_notes;
create policy "Lead notes full access" on lead_notes for all to authenticated using (true) with check (true);

drop policy if exists "Lead activities full access" on lead_activities;
create policy "Lead activities full access" on lead_activities for all to authenticated using (true) with check (true);

drop policy if exists "Follow ups full access" on follow_ups;
create policy "Follow ups full access" on follow_ups for all to authenticated using (true) with check (true);

drop policy if exists "Sales records full access" on sales_records;
create policy "Sales records full access" on sales_records for all to authenticated using (true) with check (true);

drop policy if exists "Tasks full access" on tasks;
create policy "Tasks full access" on tasks for all to authenticated using (true) with check (true);

drop policy if exists "Notifications own" on notifications;
create policy "Notifications own" on notifications for all to authenticated using (auth.uid() = recipient_id);

drop policy if exists "Audit logs readable" on audit_logs;
create policy "Audit logs readable" on audit_logs for select to authenticated using (true);
drop policy if exists "Audit logs insert" on audit_logs;
create policy "Audit logs insert" on audit_logs for insert to authenticated with check (true);

-- ----------------------------------------------------------------------------
-- 4. DEFAULT REFERENCE DATA SEEDING (Idempotent)
-- ----------------------------------------------------------------------------

-- Pipeline stages
insert into pipeline_stages (key, label, position, color, is_won, is_lost) values
  ('new', 'New', 1, '#64748B', false, false),
  ('contacted', 'Contacted', 2, '#0EA5E9', false, false),
  ('qualified', 'Qualified', 3, '#2563EB', false, false),
  ('meeting', 'Meeting', 4, '#7C3AED', false, false),
  ('proposal', 'Proposal', 5, '#F59E0B', false, false),
  ('negotiation', 'Negotiation', 6, '#F97316', false, false),
  ('won', 'Won', 7, '#16A34A', true, false),
  ('lost', 'Lost', 8, '#DC2626', false, true)
on conflict (key) do update set
  label = excluded.label,
  position = excluded.position,
  color = excluded.color;

-- Lead sources
insert into lead_sources (name, is_system, is_active) values
  ('Website', true, true),
  ('Referral', true, true),
  ('LinkedIn', true, true),
  ('WhatsApp', true, true),
  ('Instagram', true, true),
  ('Facebook', true, true),
  ('Google Ads', true, true),
  ('Event', true, true),
  ('Cold Call', true, true),
  ('Partner', true, true),
  ('Email', true, true),
  ('Other', true, true)
on conflict (name) do nothing;

-- 54 Standardized Telecom & IT Services Catalog
insert into products (name, sku, category, description, unit_rate, tax_rate, is_active) values
  -- A. Telecom Network Implementation
  ('RAN Implementation', 'TEL-RAN', 'Telecom Network Implementation', 'Radio Access Network implementation and integration', 0, 18, true),
  ('BTS Installation & Commissioning', 'TEL-BTS', 'Telecom Network Implementation', 'Base Transceiver Station site setup and commissioning', 0, 18, true),
  ('Small Cell Deployment', 'TEL-SCELL', 'Telecom Network Implementation', 'Small cell and micro cell deployment for network densification', 0, 18, true),
  ('5G / 4G Rollout Services', 'TEL-5GROLL', 'Telecom Network Implementation', 'Comprehensive greenfield and brownfield mobile network rollout', 0, 18, true),
  ('Microwave Link Installation', 'TEL-MWAVE', 'Telecom Network Implementation', 'Microwave hop alignment, installation, and link commissioning', 0, 18, true),
  ('Optical Fiber Cable (OFC) Laying & Splicing', 'TEL-OFC', 'Telecom Network Implementation', 'Trenching, ducting, blowing, splicing, and OTDR testing of OFC', 0, 18, true),
  ('Tower Erection & Maintenance', 'TEL-TOWER', 'Telecom Network Implementation', 'Ground-based and rooftop telecom tower erection and maintenance', 0, 18, true),
  ('In-Building Solutions (IBS)', 'TEL-IBS', 'Telecom Network Implementation', 'Distributed Antenna Systems (DAS) and indoor cellular coverage', 0, 18, true),
  ('Drive Test & Network Optimization', 'TEL-DTEST', 'Telecom Network Implementation', 'RF drive testing, benchmarking, and KPI optimization services', 0, 18, true),
  ('EMF Survey & Compliance', 'TEL-EMF', 'Telecom Network Implementation', 'Electromagnetic field radiation measurement and DoT compliance certification', 0, 18, true),
  ('Telecom Site Audit', 'TEL-AUDIT', 'Telecom Network Implementation', 'Technical, structural, and electrical safety site audits', 0, 18, true),
  ('Power Plant & Battery Bank Installation', 'TEL-PWR', 'Telecom Network Implementation', 'SMPS power plant, battery bank, and DG set installation', 0, 18, true),

  -- B. IT and Network Infrastructure
  ('Enterprise LAN / WAN Setup', 'IT-LANWAN', 'IT and Network Infrastructure', 'Campus and branch office LAN/WAN design and deployment', 0, 18, true),
  ('Structured Cabling Solutions', 'IT-CABLE', 'IT and Network Infrastructure', 'Cat6/Cat6A cabling, patch panels, cable trays, and rack management', 0, 18, true),
  ('Wi-Fi & Wireless Network Deployment', 'IT-WIFI', 'IT and Network Infrastructure', 'Enterprise WLAN design, heat mapping, AP deployment, and controller config', 0, 18, true),
  ('Router & Switch Configuration', 'IT-ROUTER', 'IT and Network Infrastructure', 'Core, distribution, and access layer routing/switching integration', 0, 18, true),
  ('Firewall & Network Security Setup', 'IT-FIREWALL', 'IT and Network Infrastructure', 'Next-Gen Firewall (NGFW), UTM, and perimeter security configuration', 0, 18, true),
  ('Data Center Setup & Cabling', 'IT-DC', 'IT and Network Infrastructure', 'Server room, raised flooring, hot/cold aisle containment, and data cabling', 0, 18, true),
  ('Server Installation & Configuration', 'IT-SERVER', 'IT and Network Infrastructure', 'Rack/blade server deployment, hypervisor setup, and provisioning', 0, 18, true),
  ('Storage Area Network (SAN / NAS)', 'IT-STORAGE', 'IT and Network Infrastructure', 'Enterprise storage array setup, iSCSI/FC zoning, and volume management', 0, 18, true),
  ('SD-WAN Deployment', 'IT-SDWAN', 'IT and Network Infrastructure', 'Software-defined wide area network rollout and orchestration', 0, 18, true),
  ('Network Monitoring Setup (NMS)', 'IT-NMS', 'IT and Network Infrastructure', 'SNMP, telemetry, and central network management monitoring setup', 0, 18, true),
  ('IP Telephony & VoIP Solutions', 'IT-VOIP', 'IT and Network Infrastructure', 'IP-PBX, SIP trunking, and enterprise VoIP endpoint deployment', 0, 18, true),
  ('CCTV & Surveillance Networking', 'IT-CCTV', 'IT and Network Infrastructure', 'IP camera cabling, NVR deployment, and security surveillance network', 0, 18, true),

  -- C. Optical Fiber & Broadband Services
  ('FTTH / FTTX Rollout', 'OFC-FTTH', 'Optical Fiber and Broadband Services', 'Fiber to the home/building end-to-end passive optical network rollout', 0, 18, true),
  ('Fiber Route Survey & GIS Mapping', 'OFC-SURVEY', 'Optical Fiber and Broadband Services', 'Right of Way (RoW) route planning, DGPS survey, and GIS digitization', 0, 18, true),
  ('Horizontal Directional Drilling (HDD)', 'OFC-HDD', 'Optical Fiber and Broadband Services', 'Trenchless cable laying, pipe pushing, and underground duct installation', 0, 18, true),
  ('Open Trenching & Ducting', 'OFC-TRENCH', 'Optical Fiber and Broadband Services', 'Manual and mechanical trenching, HDPE duct laying, and backfilling', 0, 18, true),
  ('Cable Blowing & Pulling', 'OFC-BLOW', 'Optical Fiber and Broadband Services', 'Compressed air fiber blowing and manual cable pulling in ducts', 0, 18, true),
  ('Fusion Splicing & Termination', 'OFC-SPLICE', 'Optical Fiber and Broadband Services', 'Core-alignment fusion splicing, FDMS patching, and joint closure sealing', 0, 18, true),
  ('OTDR Testing & Chromatic Dispersion', 'OFC-OTDR', 'Optical Fiber and Broadband Services', 'Optical time-domain reflectometer testing, link loss and PMD measurement', 0, 18, true),
  ('Fiber Fault Localization & Restoration', 'OFC-RESTORE', 'Optical Fiber and Broadband Services', 'Emergency cut rectification, fast-response fiber repair, and re-splicing', 0, 18, true),
  ('Dark Fiber Leasing Assistance', 'OFC-LEASE', 'Optical Fiber and Broadband Services', 'Point-to-point dark fiber connectivity verification and lease support', 0, 18, true),
  ('Last-Mile Connectivity Delivery', 'OFC-LASTMILE', 'Optical Fiber and Broadband Services', 'Dedicated enterprise leased line and broadband last-mile delivery', 0, 18, true),

  -- D. Telecom & IT Operations & Maintenance
  ('Telecom Site O&M (First Line Maintenance)', 'OM-FLM', 'Telecom and IT Operations and Maintenance', '24x7 corrective and preventive site maintenance and troubleshooting', 0, 18, true),
  ('Fiber Route Patrolling & Protection', 'OM-PATROL', 'Telecom and IT Operations and Maintenance', 'Daily route surveillance, construction RoW guarding, and cut prevention', 0, 18, true),
  ('Tower Structural Health & Painting', 'OM-TOWER', 'Telecom and IT Operations and Maintenance', 'Torquing, guy wire tensioning, rust treatment, and aviation warning paint', 0, 18, true),
  ('Diesel Generator (DG) Maintenance', 'OM-DG', 'Telecom and IT Operations and Maintenance', 'Site backup generator servicing, B-check, and automated AMF panel checks', 0, 18, true),
  ('Battery Bank Health Check & Capacity Test', 'OM-BATTERY', 'Telecom and IT Operations and Maintenance', 'Conductance testing, deep discharge capacity tests, and cell equalization', 0, 18, true),
  ('Air Conditioner (PAC) Maintenance', 'OM-PAC', 'Telecom and IT Operations and Maintenance', 'Precision air conditioning system servicing for telecom shelter cooling', 0, 18, true),
  ('Network Operations Center (NOC) Support', 'OM-NOC', 'Telecom and IT Operations and Maintenance', 'Tier-1/Tier-2 remote alarm monitoring, dispatch, and SLA ticketing', 0, 18, true),
  ('Annual Maintenance Contract (IT AMC)', 'OM-ITAMC', 'Telecom and IT Operations and Maintenance', 'Comprehensive or non-comprehensive enterprise hardware and network AMC', 0, 18, true),
  ('Spares Management & Logistics', 'OM-SPARES', 'Telecom and IT Operations and Maintenance', 'Critical telecom spares warehousing, reverse logistics, and RMA handling', 0, 18, true),
  ('Statutory & Safety Audits', 'OM-SAFETY', 'Telecom and IT Operations and Maintenance', 'Height safety gear, electrical earthing pit testing, and fire safety audits', 0, 18, true),

  -- E. Cloud, Cyber Security & Managed Services
  ('Cloud Migration Services', 'MS-CLOUD', 'Cloud Cyber Security and Managed Services', 'Workload assessment, cloud architecture design, and server migration', 0, 18, true),
  ('Managed Firewall & SOC Services', 'MS-SOC', 'Cloud Cyber Security and Managed Services', '24x7 security operations center, SIEM monitoring, and incident response', 0, 18, true),
  ('Vulnerability Assessment (VAPT)', 'MS-VAPT', 'Cloud Cyber Security and Managed Services', 'Network and web app penetration testing, vulnerability remediation plans', 0, 18, true),
  ('Backup & Disaster Recovery (DRaaS)', 'MS-DR', 'Cloud Cyber Security and Managed Services', 'Automated off-site cloud backups, RPO/RTO planning, and DR replication', 0, 18, true),
  ('Endpoint Detection & Response (EDR)', 'MS-EDR', 'Cloud Cyber Security and Managed Services', 'Enterprise antivirus, threat hunting, and centralized host protection', 0, 18, true),
  ('Email Security & Anti-Phishing', 'MS-EMAIL', 'Cloud Cyber Security and Managed Services', 'Advanced spam filtering, DMARC/DKIM/SPF enforcement, and DLP setup', 0, 18, true),
  ('Identity & Access Management (IAM)', 'MS-IAM', 'Cloud Cyber Security and Managed Services', 'Single Sign-On (SSO), Multi-Factor Authentication (MFA), and directory sync', 0, 18, true),
  ('Managed IT Helpdesk (L1/L2)', 'MS-DESK', 'Cloud Cyber Security and Managed Services', 'Remote desktop support, IT asset onboarding, and user ticket resolution', 0, 18, true),

  -- F. Other / Custom Services
  ('Custom Telecom Engineering Service', 'CUST-TEL', 'Other / Custom Services', 'Bespoke telecom engineering, radio network, or transmission service', 0, 18, true),
  ('Custom IT Infrastructure Solution', 'CUST-IT', 'Other / Custom Services', 'Specialized IT systems integration, custom hardware, or tailored software deployment', 0, 18, true)
on conflict do nothing;

-- Ensure zero-state for sales pipeline (clean slate for customers)
-- Zero mock leads, zero mock customers, zero mock sales records.
