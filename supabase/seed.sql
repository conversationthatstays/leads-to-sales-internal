-- ============================================================================
-- Demo / seed data — realistic Indian B2B sales scenario
-- Run AFTER 0001_init.sql and AFTER you have created at least one auth user
-- (sign up via the app first), then update the UUIDs below or use the
-- provided helper query at the bottom to wire profiles automatically.
-- ============================================================================

-- Lead sources
insert into lead_sources (name, is_system) values
  ('Website', true), ('Referral', true), ('LinkedIn', true), ('WhatsApp', true),
  ('Instagram', true), ('Facebook', true), ('Google Ads', true), ('Event', true),
  ('Cold Call', true), ('Partner', true), ('Email', true), ('Other', true)
on conflict (name) do nothing;

-- Pipeline stages (ordered)
insert into pipeline_stages (key, label, position, color, is_won, is_lost) values
  ('new', 'New', 1, '#64748B', false, false),
  ('contacted', 'Contacted', 2, '#0EA5E9', false, false),
  ('qualified', 'Qualified', 3, '#2563EB', false, false),
  ('meeting', 'Meeting', 4, '#7C3AED', false, false),
  ('proposal', 'Proposal', 5, '#F59E0B', false, false),
  ('negotiation', 'Negotiation', 6, '#F97316', false, false),
  ('won', 'Won', 7, '#16A34A', true, false),
  ('lost', 'Lost', 8, '#DC2626', false, true)
on conflict (key) do nothing;

-- Products / services
insert into products (name, sku, description, unit_rate, tax_rate) values
  ('CloudSuite ERP - Standard', 'ERP-STD', 'Cloud ERP for SMEs, up to 25 users', 250000, 18),
  ('CloudSuite ERP - Enterprise', 'ERP-ENT', 'Cloud ERP, unlimited users, custom modules', 850000, 18),
  ('SalesBoost CRM License (per seat/yr)', 'CRM-SEAT', 'Annual CRM license per seat', 18000, 18),
  ('Implementation & Onboarding', 'SVC-IMPL', 'One-time implementation services', 150000, 18),
  ('AMC Support - Gold', 'AMC-GOLD', 'Annual maintenance contract, priority support', 96000, 18),
  ('Custom Integration Package', 'SVC-INTG', 'API integrations with third-party systems', 220000, 18),
  ('Data Migration Service', 'SVC-MIG', 'Legacy data migration & cleansing', 85000, 18),
  ('Training Workshop (2-day)', 'SVC-TRN', 'On-site or virtual training workshop', 40000, 18)
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- NOTE ON USERS: Supabase requires auth.users to be created via Supabase Auth
-- (sign-up flow, or the Admin API), not raw SQL inserts. After creating your
-- admin/manager/executive accounts through the app's sign-up screen, run:
--
--   update profiles set role = 'admin' where email = 'you@company.com';
--   update profiles set role = 'sales_manager' where email = 'manager@company.com';
--   update profiles set role = 'sales_executive', manager_id = (select id from profiles where email='manager@company.com')
--     where email = 'exec@company.com';
--
-- Then re-run the block below (it looks up profiles by email) to attach
-- demo leads/customers/etc. to real users.
-- ----------------------------------------------------------------------------

do $$
declare
  v_admin uuid;
  v_manager uuid;
  v_exec1 uuid;
  v_exec2 uuid;
  v_src_website uuid; v_src_referral uuid; v_src_linkedin uuid; v_src_whatsapp uuid;
  v_src_ads uuid; v_src_event uuid; v_src_cold uuid; v_src_partner uuid;
  v_stage_new uuid; v_stage_contacted uuid; v_stage_qualified uuid; v_stage_meeting uuid;
  v_stage_proposal uuid; v_stage_negotiation uuid; v_stage_won uuid; v_stage_lost uuid;
  v_prod_erp_std uuid; v_prod_erp_ent uuid; v_prod_crm uuid;
  v_lead_id uuid;
  v_customer_id uuid;
begin
  select id into v_admin from profiles where role = 'admin' order by created_at limit 1;
  select id into v_manager from profiles where role = 'sales_manager' order by created_at limit 1;
  select id into v_exec1 from profiles where role = 'sales_executive' order by created_at limit 1;
  select id into v_exec2 from profiles where role = 'sales_executive' order by created_at offset 1 limit 1;

  if v_admin is null then
    raise notice 'No profiles found yet. Sign up at least one user via the app, then re-run seed.sql.';
    return;
  end if;

  -- fall back so demo data still has an owner even with only 1-2 users
  v_manager := coalesce(v_manager, v_admin);
  v_exec1 := coalesce(v_exec1, v_manager);
  v_exec2 := coalesce(v_exec2, v_exec1);

  select id into v_src_website from lead_sources where name = 'Website';
  select id into v_src_referral from lead_sources where name = 'Referral';
  select id into v_src_linkedin from lead_sources where name = 'LinkedIn';
  select id into v_src_whatsapp from lead_sources where name = 'WhatsApp';
  select id into v_src_ads from lead_sources where name = 'Google Ads';
  select id into v_src_event from lead_sources where name = 'Event';
  select id into v_src_cold from lead_sources where name = 'Cold Call';
  select id into v_src_partner from lead_sources where name = 'Partner';

  select id into v_stage_new from pipeline_stages where key = 'new';
  select id into v_stage_contacted from pipeline_stages where key = 'contacted';
  select id into v_stage_qualified from pipeline_stages where key = 'qualified';
  select id into v_stage_meeting from pipeline_stages where key = 'meeting';
  select id into v_stage_proposal from pipeline_stages where key = 'proposal';
  select id into v_stage_negotiation from pipeline_stages where key = 'negotiation';
  select id into v_stage_won from pipeline_stages where key = 'won';
  select id into v_stage_lost from pipeline_stages where key = 'lost';

  select id into v_prod_erp_std from products where sku = 'ERP-STD';
  select id into v_prod_erp_ent from products where sku = 'ERP-ENT';
  select id into v_prod_crm from products where sku = 'CRM-SEAT';

  -- ---- Leads --------------------------------------------------------------
  insert into leads (customer_name, company_name, designation, phone, email, location, lead_source_id, product_id, requirement, estimated_deal_value, budget, priority, lead_score, assigned_to, stage_id, probability, expected_closing_date, next_follow_up_at, notes, created_by)
  values
    ('Rohan Mehta', 'Meridian Textiles Pvt Ltd', 'Operations Head', '+91 98200 11223', 'rohan.mehta@meridiantex.in', 'Ahmedabad', v_src_website, v_prod_erp_std, 'Looking to replace legacy inventory system with cloud ERP', 450000, 500000, 'high', 78, v_exec1, v_stage_qualified, 55, current_date + 21, now() + interval '4 hours', 'Very responsive, decision maker confirmed.', v_exec1),
    ('Ananya Iyer', 'Bluewave Logistics', 'Founder & CEO', '+91 98450 22331', 'ananya@bluewavelog.com', 'Bengaluru', v_src_referral, v_prod_erp_ent, 'Multi-warehouse ERP with route optimization', 1200000, 1500000, 'urgent', 92, v_exec1, v_stage_negotiation, 75, current_date + 10, now() + interval '1 day', 'Referred by existing client Speedcart. Comparing with Zoho.', v_exec1),
    ('Karan Talwar', 'Talwar & Sons Steel', 'Director', '+91 99870 44556', 'karan@talwarsteel.in', 'Ludhiana', v_src_cold, v_prod_erp_std, 'Basic accounting + inventory for steel trading', 280000, 300000, 'medium', 45, v_exec2, v_stage_contacted, 25, current_date + 40, now() + interval '2 days', 'Initial call done, needs demo scheduled.', v_exec2),
    ('Priya Nair', 'Coral Health Diagnostics', 'IT Manager', '+91 90210 33445', 'priya.nair@coralhealth.in', 'Kochi', v_src_linkedin, v_prod_crm, 'Sales CRM for lab equipment sales team', 216000, 250000, 'medium', 60, v_exec1, v_stage_meeting, 40, current_date + 30, now() + interval '3 hours', 'Demo scheduled with 3 stakeholders.', v_exec1),
    ('Vikram Desai', 'Desai Agro Exports', 'Managing Partner', '+91 98980 55667', 'vikram@desaiagro.com', 'Nashik', v_src_event, v_prod_erp_ent, 'Export compliance + inventory tracking', 950000, 1000000, 'high', 70, v_exec2, v_stage_proposal, 60, current_date + 15, now() + interval '6 hours', 'Proposal sent, awaiting board approval.', v_exec2),
    ('Sneha Kulkarni', 'Orbit Fintech Solutions', 'CTO', '+91 91234 66778', 'sneha.k@orbitfintech.io', 'Pune', v_src_website, v_prod_crm, 'CRM for enterprise sales pipeline', 180000, 200000, 'medium', 55, v_exec1, v_stage_new, 10, current_date + 45, now() + interval '1 day', 'Filled contact form, not yet contacted.', v_exec1),
    ('Arjun Reddy', 'Sunrise Realty Group', 'VP Sales', '+91 90000 77889', 'arjun.reddy@sunriserealty.in', 'Hyderabad', v_src_whatsapp, v_prod_crm, 'Lead management for 40-person sales team', 720000, 800000, 'urgent', 88, v_exec2, v_stage_negotiation, 80, current_date + 7, now() + interval '2 hours', 'Final pricing negotiation, competitor is Salesforce.', v_exec2),
    ('Meera Pillai', 'Zenith Pharma Distributors', 'Procurement Head', '+91 99110 88990', 'meera.pillai@zenithpharma.in', 'Chennai', v_src_partner, v_prod_erp_std, 'Distribution + batch tracking ERP', 380000, 400000, 'low', 30, v_exec1, v_stage_contacted, 20, current_date + 60, now() + interval '5 days', 'Low urgency, evaluating multiple vendors.', v_exec1),
    ('Aditya Bhatia', 'Bhatia Motors', 'Owner', '+91 98765 12121', 'aditya@bhatiamotors.in', 'Delhi NCR', v_src_cold, v_prod_erp_std, 'Showroom + service center management', 320000, null, 'medium', 40, v_exec2, v_stage_new, 10, current_date + 50, now() + interval '2 days', 'Cold call, mild interest.', v_exec2),
    ('Divya Shah', 'GreenLeaf FoodTech', 'Co-founder', '+91 90987 65432', 'divya@greenleaffoodtech.com', 'Surat', v_src_linkedin, v_prod_erp_ent, 'Production planning + procurement ERP', 680000, 700000, 'high', 82, v_exec1, v_stage_qualified, 50, current_date + 25, now() - interval '1 day', 'Follow-up overdue - reach out today.', v_exec1),
    ('Rahul Chandran', 'Vertex Industrial Supplies', 'GM Operations', '+91 99001 23456', 'rahul.c@vertexindustrial.in', 'Coimbatore', v_src_ads, v_prod_erp_std, 'Multi-branch inventory sync', 410000, 450000, 'medium', 48, v_exec2, v_stage_meeting, 35, current_date + 35, now() - interval '3 hours', 'Overdue follow-up after demo.', v_exec2),
    ('Ishita Verma', 'Lumina Interiors', 'Founder', '+91 91771 34567', 'ishita@luminainteriors.in', 'Jaipur', v_src_referral, v_prod_crm, 'Project + client CRM for interior design studio', 96000, 120000, 'low', 25, v_exec1, v_stage_new, 10, current_date + 55, null, 'Just added, not yet contacted.', v_exec1)
  returning id into v_lead_id;

  -- A couple of Won/Lost leads for realistic funnel + reports
  insert into leads (customer_name, company_name, designation, phone, email, location, lead_source_id, product_id, requirement, estimated_deal_value, priority, lead_score, assigned_to, stage_id, probability, expected_closing_date, notes, status, actual_sales_value, quotation_value, created_by)
  values
    ('Nikhil Rao', 'Speedcart Logistics', 'COO', '+91 98220 99887', 'nikhil@speedcart.in', 'Bengaluru', v_src_referral, v_prod_erp_ent, 'Fleet + warehouse ERP', 1350000, 'urgent', 95, v_exec1, v_stage_won, 100, current_date - 5, 'Signed after 6-week cycle. Great reference customer.', 'won', 1280000, 1350000, v_exec1),
    ('Farhan Sheikh', 'Crescent Apparel Co', 'Director', '+91 90112 34556', 'farhan@crescentapparel.in', 'Mumbai', v_src_ads, v_prod_erp_std, 'Retail inventory ERP', 300000, 'medium', 50, v_exec2, v_stage_lost, 0, current_date - 12, 'Chose competitor due to lower price.', 'lost', null, 285000, v_exec2)
  returning id into v_lead_id;

  update leads set lost_reason = 'Price too high vs competitor (Zoho Inventory)', lost_competitor = 'Zoho'
  where company_name = 'Crescent Apparel Co';

  -- ---- Customer from the Won lead -----------------------------------------
  insert into customers (company_name, primary_contact_name, designation, phone, email, location, account_owner_id, total_revenue, notes)
  values ('Speedcart Logistics', 'Nikhil Rao', 'COO', '+91 98220 99887', 'nikhil@speedcart.in', 'Bengaluru', v_exec1, 1280000, 'Converted from won deal. High-value strategic account.')
  returning id into v_customer_id;

  update leads set customer_id = v_customer_id where company_name = 'Speedcart Logistics';

  insert into sales (lead_id, customer_id, salesperson_id, amount, closed_at, notes)
  select id, v_customer_id, v_exec1, 1280000, current_date - 5, 'Initial ERP Enterprise deal'
  from leads where company_name = 'Speedcart Logistics';

  -- ---- Follow-ups -----------------------------------------------------------
  insert into follow_ups (lead_id, owner_id, method, scheduled_at, status, priority, next_action, created_by)
  select id, assigned_to, 'call', next_follow_up_at, case when next_follow_up_at < now() then 'missed' else 'scheduled' end, priority, 'Discuss pricing and get final decision', assigned_to
  from leads where next_follow_up_at is not null;

  -- ---- Opportunities (from qualified+ leads) --------------------------------
  insert into opportunities (lead_id, deal_name, expected_value, probability, expected_closing_date, product_id, salesperson_id, stage_id, notes)
  select id, company_name || ' - ' || coalesce((select name from products where id = product_id), 'Deal'), estimated_deal_value, probability, expected_closing_date, product_id, assigned_to, stage_id, 'Auto-created from qualified lead'
  from leads where stage_id in (v_stage_qualified, v_stage_meeting, v_stage_proposal, v_stage_negotiation);

  -- ---- Sample quotation ------------------------------------------------------
  insert into quotations (lead_id, customer_id, billing_address, contact_person, validity_date, payment_terms, status, created_by)
  select id, null, company_name || ', ' || location, customer_name, current_date + 15, '50% advance, 50% on delivery', 'sent', assigned_to
  from leads where company_name = 'Bluewave Logistics'
  returning id into v_lead_id;

  insert into quotation_items (quotation_id, product_id, description, quantity, unit_rate, tax_percent, line_total)
  select v_lead_id, v_prod_erp_ent, 'CloudSuite ERP - Enterprise', 1, 850000, 18, 850000 * 1.18;

  update quotations set subtotal = 850000, tax_total = 850000 * 0.18, grand_total = 850000 * 1.18
  where id = v_lead_id;

  -- ---- Tasks ------------------------------------------------------------------
  insert into tasks (title, assigned_to, priority, due_date, status, lead_id, created_by)
  select 'Send revised proposal to ' || company_name, assigned_to, priority, now() + interval '2 days', 'todo', id, assigned_to
  from leads where stage_id = v_stage_proposal;

  insert into tasks (title, assigned_to, priority, due_date, status, created_by)
  values
    ('Prepare Q3 pipeline review deck', v_manager, 'high', now() + interval '3 days', 'in_progress', v_manager),
    ('Follow up with Speedcart on renewal', v_exec1, 'medium', now() + interval '10 days', 'todo', v_exec1);

  -- ---- Notifications ------------------------------------------------------------
  insert into notifications (recipient_id, type, title, body, link)
  values
    (v_exec1, 'follow_up_overdue', 'Overdue follow-up', 'GreenLeaf FoodTech follow-up is overdue', '/follow-ups'),
    (v_exec2, 'follow_up_overdue', 'Overdue follow-up', 'Vertex Industrial Supplies follow-up is overdue', '/follow-ups'),
    (v_exec1, 'deal_won', 'Deal Won!', 'Speedcart Logistics closed for ₹12,80,000', '/customers'),
    (v_manager, 'high_value_lead', 'High value lead', 'Bluewave Logistics (₹12,00,000) is in Negotiation', '/pipeline');

  -- ---- Audit log sample -------------------------------------------------------
  insert into audit_logs (actor_id, action, entity_type, entity_id, old_value, new_value)
  select v_exec1, 'stage_changed', 'lead', id, '{"stage":"proposal"}'::jsonb, '{"stage":"negotiation"}'::jsonb
  from leads where company_name = 'Bluewave Logistics';

  raise notice 'Seed data inserted successfully.';
end $$;
