-- ============================================================================
-- Pipeline OS — Production Readiness Migration
-- ============================================================================
-- 1. Product Enhancements & Category Support
-- 2. Custom Product Support (custom_product_name on leads, opps, quotes)
-- 3. Multi-service association join table (lead_products)
-- 4. 54 Standardized Telecom & IT Services Catalog across 5 Categories + Other
-- 5. Role-Based Access Control & Strict Row-Level Security (RLS) Overhaul
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SCHEMA ENHANCEMENTS
-- ----------------------------------------------------------------------------
alter table products add column if not exists category text;

alter table leads add column if not exists custom_product_name text;

alter table opportunities add column if not exists custom_product_name text;

alter table quotations add column if not exists custom_product_name text;

-- Additive multi-service join table
create table if not exists lead_products (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  custom_product_name text,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_products_lead on lead_products(lead_id);
create index if not exists idx_lead_products_product on lead_products(product_id);

alter table lead_products enable row level security;

-- ----------------------------------------------------------------------------
-- 2. STANDARDIZED TELECOM & IT SERVICES CATALOG
-- ----------------------------------------------------------------------------
-- Deactivate old mock ERP/CRM products
update products
set is_active = false
where sku in ('ERP-STD', 'ERP-ENT', 'CRM-SEAT', 'SVC-IMPL', 'AMC-GOLD', 'SVC-INTG', 'SVC-MIG', 'SVC-TRN');

-- Insert 54 standardized offerings across 5 categories + Other / Custom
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
  ('Server Installation & Configuration', 'IT-SERVER', 'IT and Network Infrastructure', 'Rack/blade server deployment, OS installation, and virtualization setup', 0, 18, true),
  ('Storage & Backup Solutions', 'IT-STORAGE', 'IT and Network Infrastructure', 'SAN, NAS, automated backup appliances, and cloud snapshot integration', 0, 18, true),
  ('Cloud Migration Services', 'IT-CLOUD', 'IT and Network Infrastructure', 'Workload assessment, cloud architecture, and multi-cloud migration', 0, 18, true),
  ('CCTV & Physical Security Systems', 'IT-CCTV', 'IT and Network Infrastructure', 'IP surveillance cameras, NVRs, video management software, and cabling', 0, 18, true),
  ('Access Control Systems', 'IT-ACS', 'IT and Network Infrastructure', 'Biometric, RFID, turnstile, and visitor management systems', 0, 18, true),
  ('Video Conferencing Setup', 'IT-VC', 'IT and Network Infrastructure', 'Boardroom AV, Zoom Rooms, Teams Rooms, and smart interactive displays', 0, 18, true),
  ('SD-WAN Implementation', 'IT-SDWAN', 'IT and Network Infrastructure', 'Software-defined wide area network deployment for multi-branch agility', 0, 18, true),

  -- C. Managed Services
  ('Annual Maintenance Contract (AMC) — IT', 'MS-AMCIT', 'Managed Services', 'Preventive and breakdown IT hardware, network, and systems AMC', 0, 18, true),
  ('Annual Maintenance Contract (AMC) — Telecom', 'MS-AMCTEL', 'Managed Services', 'Active and passive telecom infrastructure maintenance contract', 0, 18, true),
  ('Network Operations Center (NOC) Support', 'MS-NOC', 'Managed Services', '24x7x365 network monitoring, incident management, and triage', 0, 18, true),
  ('Security Operations Center (SOC) Services', 'MS-SOC', 'Managed Services', 'Managed SIEM, threat hunting, continuous monitoring, and incident response', 0, 18, true),
  ('Telecom Site Operations & Maintenance (O&M)', 'MS-SITOM', 'Managed Services', 'Diesel filling, uptime management, and passive infrastructure O&M', 0, 18, true),
  ('IT Helpdesk & End-User Support (L1/L2/L3)', 'MS-HELPDESK', 'Managed Services', 'Tiered desktop, application, and end-user computing support', 0, 18, true),
  ('Facility Management Services (FMS)', 'MS-FMS', 'Managed Services', 'On-site technical facility engineering and IT asset management', 0, 18, true),
  ('Cloud Infrastructure Management', 'MS-CLOUDMGMT', 'Managed Services', 'AWS, Azure, and GCP monitoring, cost optimization, and sysadmin', 0, 18, true),
  ('Database Administration Services', 'MS-DBA', 'Managed Services', 'Remote DBA for PostgreSQL, MySQL, MS SQL, and Oracle databases', 0, 18, true),
  ('Disaster Recovery Management', 'MS-DR', 'Managed Services', 'DR drills, RTO/RPO assurance, automated failover and business continuity', 0, 18, true),
  ('SLA-Based Managed Network Services', 'MS-SLA', 'Managed Services', 'Guaranteed uptime, MTTR metrics, and committed end-to-end network SLAs', 0, 18, true),

  -- D. Staffing and Resource Management
  ('Telecom Field Engineers Staffing', 'STF-TELFE', 'Staffing and Resource Management', 'Experienced field telecom engineers deployed on contract basis', 0, 18, true),
  ('RF / Drive Test Engineers', 'STF-RF', 'Staffing and Resource Management', 'Skilled radio frequency engineers and drive test technicians', 0, 18, true),
  ('Network Engineers (L1 / L2 / L3)', 'STF-NETENG', 'Staffing and Resource Management', 'Certified routing, switching, and firewall engineers', 0, 18, true),
  ('IT Support Engineers', 'STF-ITENG', 'Staffing and Resource Management', 'Onsite and remote desktop engineers and systems administrators', 0, 18, true),
  ('Project Managers / Coordinators', 'STF-PM', 'Staffing and Resource Management', 'PMP-certified managers and rollout coordinators for infrastructure projects', 0, 18, true),
  ('Tower Technicians & Riggers', 'STF-RIGGER', 'Staffing and Resource Management', 'Certified climbing riggers for antenna mounting and tower work', 0, 18, true),
  ('Optical Fiber Technicians', 'STF-OFCTECH', 'Staffing and Resource Management', 'Splicing, OTDR testing, and route maintenance specialists', 0, 18, true),
  ('Software Developers (On-Demand)', 'STF-DEV', 'Staffing and Resource Management', 'Full-stack, frontend, and backend contract developer placement', 0, 18, true),
  ('Database & Cloud Administrators', 'STF-DBADMIN', 'Staffing and Resource Management', 'Cloud architects, DevOps engineers, and database administrators', 0, 18, true),
  ('Dedicated Resource Deployment (Long-Term)', 'STF-DEDICATED', 'Staffing and Resource Management', 'Long-term dedicated manpower augmentation and management', 0, 18, true),
  ('Short-Term Project-Based Staffing', 'STF-SHORTTERM', 'Staffing and Resource Management', 'Rapid surge staffing for specific milestones and deadlines', 0, 18, true),

  -- E. Project Management & Professional Services
  ('End-to-End Telecom Project Management', 'PM-E2ETEL', 'Project Management & Professional Services', 'Turnkey project management from site acquisition to handover', 0, 18, true),
  ('IT Infrastructure Project Management', 'PM-E2EIT', 'Project Management & Professional Services', 'Turnkey office IT, data center, and campus project management', 0, 18, true),
  ('Network Audit & Assessment', 'PM-NETAUDIT', 'Project Management & Professional Services', 'Vulnerability, performance, capacity, and architectural gap audits', 0, 18, true),
  ('Quality Assurance & Quality Control (QA/QC)', 'PM-QAQC', 'Project Management & Professional Services', 'Third-party installation quality checks, snagging, and acceptance testing', 0, 18, true),
  ('Vendor Management Services', 'PM-VENDOR', 'Project Management & Professional Services', 'OEM evaluation, contract negotiation, and subcontractor oversight', 0, 18, true),
  ('Regulatory Compliance & Permitting', 'PM-REG', 'Project Management & Professional Services', 'Liaising with civic authorities, RoW permissions, and statutory approvals', 0, 18, true),
  ('Technical Consulting & Advisory', 'PM-CONSULT', 'Project Management & Professional Services', 'Strategic technology roadmap, RFPs, and solution architecture design', 0, 18, true),

  -- F. Other / Custom Product or Service
  ('Other / Custom Product or Service', 'CUST-OTHER', 'Other / Custom Product or Service', 'Custom product or service requirement specified by client', 0, 18, true)
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 3. STRICT ROW-LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

-- Helper function: is_in_my_team (Manager sees self + direct reportees)
create or replace function is_in_my_team(target_user uuid)
returns boolean as $$
  select target_user = auth.uid()
     or exists (
       select 1 from public.profiles p
       where p.id = target_user and p.manager_id = auth.uid()
     );
$$ language sql stable security definer set search_path = public;

-- LEADS POLICIES
drop policy if exists leads_select on leads;
drop policy if exists leads_insert on leads;
drop policy if exists leads_update on leads;
drop policy if exists leads_delete on leads;

create policy leads_select on leads for select using (
  is_admin()
  or (assigned_to is not null and is_in_my_team(assigned_to))
  or created_by = auth.uid()
  or (assigned_to is null and (is_manager_or_admin() or created_by = auth.uid()))
);

create policy leads_insert on leads for insert with check (
  auth.uid() is not null
);

create policy leads_update on leads for update using (
  is_admin()
  or (assigned_to is not null and is_in_my_team(assigned_to))
  or created_by = auth.uid()
);

create policy leads_delete on leads for delete using (
  is_admin()
  or (auth_role() = 'sales_manager' and (
    (assigned_to is not null and is_in_my_team(assigned_to)) or created_by = auth.uid()
  ))
);

-- LEAD PRODUCTS POLICIES
drop policy if exists lead_products_select on lead_products;
drop policy if exists lead_products_write on lead_products;

create policy lead_products_select on lead_products for select using (
  exists (
    select 1 from leads l where l.id = lead_id and (
      is_admin()
      or (l.assigned_to is not null and is_in_my_team(l.assigned_to))
      or l.created_by = auth.uid()
      or (l.assigned_to is null and (is_manager_or_admin() or l.created_by = auth.uid()))
    )
  )
);

create policy lead_products_write on lead_products for all using (
  exists (
    select 1 from leads l where l.id = lead_id and (
      is_admin()
      or (l.assigned_to is not null and is_in_my_team(l.assigned_to))
      or l.created_by = auth.uid()
      or (l.assigned_to is null and (is_manager_or_admin() or l.created_by = auth.uid()))
    )
  )
) with check (auth.uid() is not null);

-- LEAD ACTIVITIES POLICIES
drop policy if exists lead_activities_select on lead_activities;
drop policy if exists lead_activities_insert on lead_activities;

create policy lead_activities_select on lead_activities for select using (
  exists (
    select 1 from leads l where l.id = lead_id and (
      is_admin()
      or (l.assigned_to is not null and is_in_my_team(l.assigned_to))
      or l.created_by = auth.uid()
      or (l.assigned_to is null and (is_manager_or_admin() or l.created_by = auth.uid()))
    )
  )
);

create policy lead_activities_insert on lead_activities for insert with check (
  auth.uid() is not null
);

-- LEAD NOTES POLICIES
drop policy if exists lead_notes_select on lead_notes;
drop policy if exists lead_notes_insert on lead_notes;

create policy lead_notes_select on lead_notes for select using (
  exists (
    select 1 from leads l where l.id = lead_id and (
      is_admin()
      or (l.assigned_to is not null and is_in_my_team(l.assigned_to))
      or l.created_by = auth.uid()
      or (l.assigned_to is null and (is_manager_or_admin() or l.created_by = auth.uid()))
    )
  )
);

create policy lead_notes_insert on lead_notes for insert with check (
  auth.uid() is not null
);

-- OPPORTUNITIES POLICIES
drop policy if exists opportunities_select on opportunities;
drop policy if exists opportunities_insert on opportunities;
drop policy if exists opportunities_update on opportunities;
drop policy if exists opportunities_delete on opportunities;

create policy opportunities_select on opportunities for select using (
  is_admin()
  or (salesperson_id is not null and is_in_my_team(salesperson_id))
  or salesperson_id = auth.uid()
);

create policy opportunities_insert on opportunities for insert with check (
  auth.uid() is not null
);

create policy opportunities_update on opportunities for update using (
  is_admin()
  or (salesperson_id is not null and is_in_my_team(salesperson_id))
  or salesperson_id = auth.uid()
);

create policy opportunities_delete on opportunities for delete using (
  is_admin()
  or (auth_role() = 'sales_manager' and (
    (salesperson_id is not null and is_in_my_team(salesperson_id)) or salesperson_id = auth.uid()
  ))
);

-- QUOTATIONS POLICIES
drop policy if exists quotations_select on quotations;
drop policy if exists quotations_insert on quotations;
drop policy if exists quotations_update on quotations;
drop policy if exists quotations_delete on quotations;

create policy quotations_select on quotations for select using (
  is_admin()
  or (created_by is not null and is_in_my_team(created_by))
  or created_by = auth.uid()
);

create policy quotations_insert on quotations for insert with check (
  auth.uid() is not null
);

create policy quotations_update on quotations for update using (
  is_admin()
  or (created_by is not null and is_in_my_team(created_by))
  or created_by = auth.uid()
);

create policy quotations_delete on quotations for delete using (
  is_admin()
  or (auth_role() = 'sales_manager' and (
    (created_by is not null and is_in_my_team(created_by)) or created_by = auth.uid()
  ))
);

-- QUOTATION ITEMS POLICIES
drop policy if exists quotation_items_select on quotation_items;
drop policy if exists quotation_items_write on quotation_items;

create policy quotation_items_select on quotation_items for select using (
  exists (
    select 1 from quotations q
    where q.id = quotation_id
      and (
        is_admin()
        or (q.created_by is not null and is_in_my_team(q.created_by))
        or q.created_by = auth.uid()
      )
  )
);

create policy quotation_items_write on quotation_items for all using (
  exists (
    select 1 from quotations q
    where q.id = quotation_id
      and (
        is_admin()
        or (q.created_by is not null and is_in_my_team(q.created_by))
        or q.created_by = auth.uid()
      )
  )
) with check (auth.uid() is not null);

-- SALES POLICIES
drop policy if exists sales_select on sales;
drop policy if exists sales_insert on sales;

create policy sales_select on sales for select using (
  is_admin()
  or (salesperson_id is not null and is_in_my_team(salesperson_id))
  or salesperson_id = auth.uid()
);

create policy sales_insert on sales for insert with check (
  auth.uid() is not null
);

-- TASKS POLICIES
drop policy if exists tasks_select on tasks;
drop policy if exists tasks_insert on tasks;
drop policy if exists tasks_update on tasks;
drop policy if exists tasks_delete on tasks;

create policy tasks_select on tasks for select using (
  is_admin()
  or (assigned_to is not null and is_in_my_team(assigned_to))
  or (created_by is not null and is_in_my_team(created_by))
  or assigned_to = auth.uid()
  or created_by = auth.uid()
);

create policy tasks_insert on tasks for insert with check (
  auth.uid() is not null
);

create policy tasks_update on tasks for update using (
  is_admin()
  or (assigned_to is not null and is_in_my_team(assigned_to))
  or (created_by is not null and is_in_my_team(created_by))
  or assigned_to = auth.uid()
  or created_by = auth.uid()
);

create policy tasks_delete on tasks for delete using (
  is_admin()
  or (assigned_to is not null and is_in_my_team(assigned_to))
  or (created_by is not null and is_in_my_team(created_by))
  or assigned_to = auth.uid()
  or created_by = auth.uid()
);

-- FOLLOW UPS POLICIES
drop policy if exists follow_ups_select on follow_ups;
drop policy if exists follow_ups_insert on follow_ups;
drop policy if exists follow_ups_update on follow_ups;
drop policy if exists follow_ups_delete on follow_ups;

create policy follow_ups_select on follow_ups for select using (
  is_admin()
  or (owner_id is not null and is_in_my_team(owner_id))
  or owner_id = auth.uid()
  or created_by = auth.uid()
);

create policy follow_ups_insert on follow_ups for insert with check (
  auth.uid() is not null
);

create policy follow_ups_update on follow_ups for update using (
  is_admin()
  or (owner_id is not null and is_in_my_team(owner_id))
  or owner_id = auth.uid()
  or created_by = auth.uid()
);

create policy follow_ups_delete on follow_ups for delete using (
  is_admin()
  or (owner_id is not null and is_in_my_team(owner_id))
  or owner_id = auth.uid()
  or created_by = auth.uid()
);

-- CUSTOMERS POLICIES
drop policy if exists customers_select on customers;
drop policy if exists customers_insert on customers;
drop policy if exists customers_update on customers;
drop policy if exists customers_delete on customers;

create policy customers_select on customers for select using (
  is_admin()
  or (account_owner_id is not null and is_in_my_team(account_owner_id))
  or account_owner_id = auth.uid()
);

create policy customers_insert on customers for insert with check (
  auth.uid() is not null
);

create policy customers_update on customers for update using (
  is_admin()
  or (account_owner_id is not null and is_in_my_team(account_owner_id))
  or account_owner_id = auth.uid()
);

create policy customers_delete on customers for delete using (
  is_admin()
);

-- AUDIT LOGS POLICIES
drop policy if exists audit_logs_select on audit_logs;
drop policy if exists audit_logs_insert on audit_logs;

create policy audit_logs_select on audit_logs for select using (
  is_admin() or auth_role() = 'sales_manager'
);

create policy audit_logs_insert on audit_logs for insert with check (
  auth.uid() is not null
);
