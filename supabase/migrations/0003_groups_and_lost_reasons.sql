-- 0003: private-by-default leads + groups, and structured lost reasons.
-- Run in the Supabase SQL editor after 0001_init.sql and 0002_production_readiness.sql.

-- ---------------------------------------------------------------------------
-- Structured lost reason (the free-text lost_reason column stays for details)
-- ---------------------------------------------------------------------------
alter table leads add column if not exists lost_category text;
alter table leads drop constraint if exists leads_lost_category_check;
alter table leads add constraint leads_lost_category_check check (
  lost_category is null or lost_category in (
    'price_too_high', 'chose_competitor', 'no_budget', 'no_response',
    'bad_timing', 'no_need', 'missing_feature', 'poor_fit', 'other'
  )
);
create index if not exists idx_leads_lost_category on leads(lost_category) where status = 'lost';

-- ---------------------------------------------------------------------------
-- Groups: members of the same group can see each other's leads
-- ---------------------------------------------------------------------------
create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists idx_group_members_user on group_members(user_id);

-- true when target_user is me, or shares at least one group with me
create or replace function shares_group_with(target_user uuid)
returns boolean as $$
  select target_user = auth.uid()
     or exists (
       select 1
       from public.group_members a
       join public.group_members b on a.group_id = b.group_id
       where a.user_id = auth.uid() and b.user_id = target_user
     );
$$ language sql stable security definer set search_path = public;

-- can I see this lead? admin: all; manager: own reports; everyone: own + group mates
create or replace function can_see_lead(l_assigned uuid, l_created uuid)
returns boolean as $$
  select is_admin()
      or (l_assigned is not null and (is_in_my_team(l_assigned) or shares_group_with(l_assigned)))
      or (l_created is not null and (l_created = auth.uid() or shares_group_with(l_created)));
$$ language sql stable security definer set search_path = public;

alter table groups enable row level security;
alter table group_members enable row level security;

drop policy if exists groups_select on groups;
drop policy if exists groups_write on groups;
create policy groups_select on groups for select using (
  is_admin() or exists (select 1 from group_members m where m.group_id = id and m.user_id = auth.uid())
);
create policy groups_write on groups for all using (is_admin()) with check (is_admin());

drop policy if exists group_members_select on group_members;
drop policy if exists group_members_write on group_members;
create policy group_members_select on group_members for select using (
  is_admin() or user_id = auth.uid() or shares_group_with(user_id)
);
create policy group_members_write on group_members for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- Leads visibility: own leads by default, group mates' leads once grouped.
-- (Managers keep seeing their direct reports; admins see everything.)
-- ---------------------------------------------------------------------------
drop policy if exists leads_select on leads;
create policy leads_select on leads for select using (can_see_lead(assigned_to, created_by));

drop policy if exists leads_update on leads;
create policy leads_update on leads for update using (can_see_lead(assigned_to, created_by));

drop policy if exists leads_delete on leads;
create policy leads_delete on leads for delete using (is_admin() or created_by = auth.uid());

drop policy if exists lead_activities_select on lead_activities;
create policy lead_activities_select on lead_activities for select using (
  exists (select 1 from leads l where l.id = lead_id and can_see_lead(l.assigned_to, l.created_by))
);

drop policy if exists lead_notes_select on lead_notes;
create policy lead_notes_select on lead_notes for select using (
  exists (select 1 from leads l where l.id = lead_id and can_see_lead(l.assigned_to, l.created_by))
);
