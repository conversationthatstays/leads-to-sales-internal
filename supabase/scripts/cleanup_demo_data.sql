-- ============================================================================
-- Pipeline OS — Safe Dummy / Seed Data Cleanup Script
-- ============================================================================
-- PURPOSE:
-- Safely delete demonstration leads, opportunities, quotations, tasks,
-- follow-ups, and sales records without affecting:
--   1. Schema and table definitions
--   2. Reference tables (lead_sources, pipeline_stages, products)
--   3. Authenticated user accounts and profiles
--
-- RUN INSTRUCTION:
-- Execute in Supabase SQL Editor. The transaction is atomic.
-- ============================================================================

BEGIN;

-- 1. Remove transactional child records first
DELETE FROM public.quotation_items;
DELETE FROM public.lead_activities;
DELETE FROM public.lead_notes;
DELETE FROM public.lead_assignments;
DELETE FROM public.lead_products;

-- 2. Remove core business records
DELETE FROM public.sales;
DELETE FROM public.quotations;
DELETE FROM public.opportunities;
DELETE FROM public.follow_ups;
DELETE FROM public.tasks;
DELETE FROM public.notifications;
DELETE FROM public.audit_logs;

-- 3. Remove leads and demo customers
DELETE FROM public.leads;
DELETE FROM public.customers;

-- 4. Reset sequence counters so new leads start cleanly from LEAD-000001
ALTER SEQUENCE IF EXISTS lead_code_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS quote_number_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS opp_code_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS cust_code_seq RESTART WITH 1;

COMMIT;

-- Verification check query (should return 0 for all operational counts):
SELECT
  (SELECT count(*) FROM public.leads) AS total_leads,
  (SELECT count(*) FROM public.opportunities) AS total_opportunities,
  (SELECT count(*) FROM public.quotations) AS total_quotations,
  (SELECT count(*) FROM public.customers) AS total_customers,
  (SELECT count(*) FROM public.sales) AS total_sales,
  (SELECT count(*) FROM public.products WHERE is_active = true) AS active_products,
  (SELECT count(*) FROM public.pipeline_stages) AS pipeline_stages,
  (SELECT count(*) FROM public.profiles) AS preserved_profiles;
