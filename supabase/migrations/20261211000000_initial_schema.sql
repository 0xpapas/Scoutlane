-- =============================================================================
-- Scoutlane — initial schema
-- B2B warm-introduction marketplace. Postgres 15+ / Supabase.
--
-- Principles
--  * All money is integer cents. Payments are SIMULATED in ledger_entries.
--  * Every table has row-level security (RLS) enabled.
--  * Status, verification, fees, budgets and the ledger are never written by
--    clients directly: SECURITY DEFINER functions check the caller's role, and
--    guard triggers reject direct edits.
--  * A prospect's identity (name, email, phone, LinkedIn) lives only in
--    `prospects`. Companies can read it only after the prospect has confirmed
--    consent. Before that they see role, company and relationship only.
--
-- This replaces the recruiting-era schema, which was never applied to any
-- shared database (see MIGRATION_PLAN.md). From here on migrations are
-- append-only.
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.platform_role       as enum ('user', 'admin');
create type public.account_type        as enum ('company', 'scout');
create type public.org_role            as enum ('owner', 'admin', 'seller', 'viewer');
create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected', 'suspended');
create type public.industry            as enum (
  'financial_services', 'insurance', 'healthcare', 'telecommunications', 'retail', 'manufacturing',
  'logistics', 'software', 'public_sector', 'energy', 'professional_services', 'media'
);
create type public.company_size        as enum ('1-50', '51-200', '201-500', '501-1000', '1001-5000', '5001+');
create type public.region              as enum ('north_america', 'uk_ireland', 'europe', 'apac', 'latam', 'mena');
create type public.persona             as enum ('c_suite', 'vp', 'director', 'manager');
create type public.relationship_kind   as enum (
  'former_colleague', 'current_colleague', 'former_manager_or_report', 'client', 'vendor',
  'board_or_advisor', 'investor', 'community', 'personal'
);
create type public.campaign_type       as enum ('account_list', 'icp');
create type public.campaign_status     as enum ('draft', 'pending_review', 'active', 'paused', 'closed', 'rejected');
create type public.introduction_status as enum (
  'proposed', 'under_review', 'approved', 'consent_confirmed', 'introduction_made',
  'meeting_scheduled', 'meeting_completed', 'qualification_verified', 'reward_approved', 'reward_paid',
  'rejected', 'duplicate', 'withdrawn', 'meeting_canceled', 'no_show', 'disputed'
);
create type public.deal_stage          as enum ('none', 'opportunity_created', 'closed_won', 'closed_lost');
create type public.exclusion_kind      as enum ('customer', 'open_opportunity', 'do_not_contact');
create type public.consent_status      as enum ('requested', 'granted', 'declined', 'revoked', 'expired');
create type public.identifier_kind     as enum ('email', 'linkedin', 'phone');
create type public.dispute_kind        as enum (
  'attribution', 'duplicate', 'qualification', 'no_show', 'payment', 'conduct', 'fraud', 'other'
);
create type public.dispute_status      as enum ('open', 'under_review', 'resolved', 'dismissed');
create type public.reward_kind         as enum ('meeting', 'deal_bonus');
create type public.ledger_account      as enum ('company_payable', 'scout_payable', 'platform_revenue');
create type public.ledger_status       as enum ('pending', 'approved', 'paid', 'void');
create type public.risk_severity       as enum ('low', 'medium', 'high');

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- "https://www.Acme.com/x" -> "acme.com". Mirrors normalizeDomain() in attribution.ts.
create or replace function public.normalize_domain(p text) returns text
language sql immutable as $$
  select nullif(split_part(split_part(split_part(split_part(
           regexp_replace(regexp_replace(lower(trim(coalesce(p, ''))), '^[a-z]+://', ''), '^www\.', ''),
         '/', 1), '?', 1), '#', 1), ':', 1), '');
$$;

-- Platform fee on an amount. Mirrors computeSplit() in money.ts.
create or replace function public.split_fee(p_amount bigint, p_bps integer, p_min bigint) returns bigint
language sql immutable as $$
  select greatest(p_min, (p_amount * p_bps) / 10000);
$$;

-- =============================================================================
-- Identity
-- =============================================================================
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text not null check (char_length(display_name) between 1 and 120),
  account_type   public.account_type not null,
  platform_role  public.platform_role not null default 'user',
  avatar_path    text,
  onboarded_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Companies. Named "organizations" because a company is a team with members.
create table public.organizations (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(name) between 1 and 160),
  slug                 citext not null unique check (slug ~ '^[a-z0-9-]{2,64}$'),
  website              text,
  email_domain         citext,
  logo_path            text,
  industry             public.industry,
  company_size         public.company_size,
  headquarters         text,
  description          text check (char_length(description) <= 5000),
  product_overview     text check (char_length(product_overview) <= 5000),
  verification_status  public.verification_status not null default 'unverified',
  verified_at          timestamptz,
  verified_by          uuid references public.profiles (id),
  created_by           uuid not null references public.profiles (id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger organizations_touch before update on public.organizations
  for each row execute function public.touch_updated_at();

create table public.organization_members (
  org_id      uuid not null references public.organizations (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        public.org_role not null,
  invited_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index on public.organization_members (user_id);

create table public.organization_invitations (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations (id) on delete cascade,
  email        citext not null,
  role         public.org_role not null check (role <> 'owner'),
  token_hash   text not null unique,          -- sha256 of the emailed token; raw token never stored
  invited_by   uuid not null references public.profiles (id),
  expires_at   timestamptz not null default now() + interval '7 days',
  accepted_at  timestamptz,
  created_at   timestamptz not null default now()
);

create table public.scout_profiles (
  user_id              uuid primary key references public.profiles (id) on delete cascade,
  handle               citext not null unique check (handle ~ '^[a-z0-9_]{3,32}$'),
  headline             text check (char_length(headline) <= 160),
  bio                  text check (char_length(bio) <= 4000),
  location             text,
  linkedin_url         text,
  -- Where the Scout's network is: used for discovery and matching.
  network_industries   public.industry[] not null default '{}',
  network_personas     public.persona[]  not null default '{}',
  network_regions      public.region[]   not null default '{}',
  expertise            text[] not null default '{}',
  verification_status  public.verification_status not null default 'unverified',
  verified_at          timestamptz,
  verified_by          uuid references public.profiles (id),
  -- Counters maintained by privileged functions, never by clients.
  reputation_score     integer not null default 0,
  introductions_count  integer not null default 0,
  meetings_count       integer not null default 0,
  deals_count          integer not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger scout_profiles_touch before update on public.scout_profiles
  for each row execute function public.touch_updated_at();

create table public.scout_experience (
  id          uuid primary key default gen_random_uuid(),
  scout_id    uuid not null references public.scout_profiles (user_id) on delete cascade,
  company     text not null check (char_length(company) between 1 and 160),
  title       text not null check (char_length(title) between 1 and 160),
  start_year  integer not null check (start_year between 1950 and 2100),
  end_year    integer check (end_year is null or end_year >= start_year),
  created_at  timestamptz not null default now()
);
create index on public.scout_experience (scout_id);

-- =============================================================================
-- Platform configuration (fees are data, not code)
-- =============================================================================
create table public.fee_schedules (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  platform_fee_bps       integer not null check (platform_fee_bps between 0 and 10000), -- 2000 = 20%
  min_platform_fee_cents bigint  not null default 0 check (min_platform_fee_cents >= 0),
  is_default             boolean not null default false,
  effective_from         timestamptz not null default now(),
  created_by             uuid references public.profiles (id),
  created_at             timestamptz not null default now()
);
create unique index fee_schedules_one_default on public.fee_schedules (is_default) where is_default;

create table public.platform_settings (
  key         text primary key,
  value       jsonb not null,
  updated_by  uuid references public.profiles (id),
  updated_at  timestamptz not null default now()
);

-- =============================================================================
-- Campaigns
-- =============================================================================
create table public.campaigns (
  id                         uuid primary key default gen_random_uuid(),
  org_id                     uuid not null references public.organizations (id) on delete restrict,
  created_by                 uuid not null references public.profiles (id),
  title                      text not null check (char_length(title) between 4 and 140),
  summary                    text not null check (char_length(summary) <= 600),
  product_overview           text not null check (char_length(product_overview) <= 8000),
  campaign_type              public.campaign_type not null default 'icp',
  -- Ideal customer profile
  target_industries          public.industry[]     not null default '{}',
  target_company_sizes       public.company_size[] not null default '{}',
  target_regions             public.region[]       not null default '{}',
  target_personas            public.persona[]      not null default '{}',
  target_titles              text[] not null default '{}',
  qualification_criteria     text[] not null default '{}',
  disqualification_criteria  text[] not null default '{}',
  -- Economics. Snapshotted when created and frozen at publish so later fee
  -- changes never alter an agreed deal.
  currency                   char(3) not null default 'USD',
  meeting_bounty_cents       bigint  not null check (meeting_bounty_cents > 0),
  deal_bonus_cents           bigint  check (deal_bonus_cents is null or deal_bonus_cents > 0),
  fee_schedule_id            uuid references public.fee_schedules (id),
  platform_fee_bps           integer not null default 0 check (platform_fee_bps between 0 and 10000),
  meeting_fee_cents          bigint  not null default 0 check (meeting_fee_cents >= 0),
  deal_fee_cents             bigint  check (deal_fee_cents >= 0),
  scout_meeting_reward_cents bigint  generated always as (meeting_bounty_cents - meeting_fee_cents) stored,
  scout_deal_reward_cents    bigint  generated always as (deal_bonus_cents - deal_fee_cents) stored,
  max_introductions          integer not null check (max_introductions between 1 and 1000),
  budget_cents               bigint  not null,
  ownership_window_days      integer not null default 180 check (ownership_window_days between 30 and 730),
  max_active_per_scout       integer not null default 5   check (max_active_per_scout between 1 and 50),
  status                     public.campaign_status not null default 'draft',
  review_note                text,
  reviewed_by                uuid references public.profiles (id),
  published_at               timestamptz,
  expires_at                 timestamptz not null,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  check (meeting_fee_cents <= meeting_bounty_cents),
  check (budget_cents >= meeting_bounty_cents)
);
create index on public.campaigns (status);
create index on public.campaigns (org_id);
create trigger campaigns_touch before update on public.campaigns
  for each row execute function public.touch_updated_at();

-- Named target accounts for account-list campaigns. Visible to Scouts.
create table public.campaign_target_accounts (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references public.campaigns (id) on delete cascade,
  company_name  text not null check (char_length(company_name) between 1 and 160),
  domain        citext,
  note          text check (char_length(note) <= 500)
);
create index on public.campaign_target_accounts (campaign_id);

-- PRIVATE to the company: existing customers, open opportunities, do-not-contact.
-- Scouts never read this; introductions to matching accounts are flagged.
create table public.account_exclusions (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  domain      citext not null,
  kind        public.exclusion_kind not null,
  note        text,
  created_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now(),
  unique (org_id, domain)
);

create table public.saved_campaigns (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  campaign_id  uuid not null references public.campaigns (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, campaign_id)
);

-- =============================================================================
-- Prospects (personal data) — owned by the Scout who knows them
-- =============================================================================
create table public.prospects (
  id              uuid primary key default gen_random_uuid(),
  scout_id        uuid not null references public.profiles (id) on delete restrict,
  full_name       text not null check (char_length(full_name) between 1 and 160),
  email           citext not null,
  phone           text,
  linkedin_url    text,
  title           text not null check (char_length(title) between 1 and 160),
  company_name    text not null check (char_length(company_name) between 1 and 160),
  company_domain  citext,
  company_size    public.company_size,
  industry        public.industry,
  region          public.region,
  -- Set on a deletion request: personal columns are scrubbed; the row stays so
  -- attribution and ledger history remain consistent.
  erased_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.prospects (scout_id);
create trigger prospects_touch before update on public.prospects
  for each row execute function public.touch_updated_at();

-- Keyed hashes of normalised identifiers, for duplicate detection across Scouts
-- without revealing one Scout's contacts to another.
create table public.prospect_identifiers (
  prospect_id  uuid not null references public.prospects (id) on delete cascade,
  kind         public.identifier_kind not null,
  value_hash   text not null,
  primary key (prospect_id, kind)
);
create index on public.prospect_identifiers (value_hash);

-- Double opt-in: the prospect's own confirmation, recorded with evidence.
create table public.prospect_consents (
  id                    uuid primary key default gen_random_uuid(),
  prospect_id           uuid not null references public.prospects (id) on delete cascade,
  org_id                uuid not null references public.organizations (id),
  status                public.consent_status not null default 'requested',
  token_hash            text unique,            -- for the prospect's confirmation link
  consent_text_version  text not null,
  -- The prospect confirms they know the Scout in this way.
  relationship_confirmed boolean,
  requested_at          timestamptz not null default now(),
  responded_at          timestamptz,
  expires_at            timestamptz not null default now() + interval '14 days',
  evidence              jsonb not null default '{}'
);
create index on public.prospect_consents (prospect_id);

create table public.data_requests (
  id               uuid primary key default gen_random_uuid(),
  prospect_id      uuid references public.prospects (id) on delete set null,
  kind             text not null check (kind in ('access', 'deletion', 'consent_withdrawal')),
  requester_email  citext not null,
  status           text not null default 'open' check (status in ('open', 'completed', 'rejected')),
  handled_by       uuid references public.profiles (id),
  handled_at       timestamptz,
  created_at       timestamptz not null default now()
);

-- =============================================================================
-- Introductions and lifecycle
-- =============================================================================
create table public.introductions (
  id                       uuid primary key default gen_random_uuid(),
  campaign_id              uuid not null references public.campaigns (id) on delete restrict,
  org_id                   uuid not null references public.organizations (id),   -- denormalised for RLS
  prospect_id              uuid not null references public.prospects (id) on delete restrict,
  scout_id                 uuid not null references public.profiles (id),
  consent_id               uuid references public.prospect_consents (id),
  status                   public.introduction_status not null default 'proposed',
  deal_stage               public.deal_stage not null default 'none',
  -- What the company sees before consent (copied from the prospect by trigger).
  prospect_title           text not null,
  prospect_company         text not null,
  prospect_company_domain  citext,
  prospect_company_size    public.company_size,
  prospect_industry        public.industry,
  -- The Scout's case for the introduction.
  relationship             public.relationship_kind not null,
  relationship_years       integer not null check (relationship_years between 0 and 60),
  relationship_context     text not null check (char_length(relationship_context) between 40 and 2000),
  relevance_note           text not null check (char_length(relevance_note) between 40 and 4000),
  has_conflict             boolean not null default false,
  conflict_details         text check (char_length(conflict_details) <= 2000),
  attested_at              timestamptz not null default now(),
  -- Integrity (set by the server, never the client)
  ownership_expires_at     timestamptz not null,
  duplicate_of             uuid references public.introductions (id),
  is_flagged_duplicate     boolean not null default false,
  exclusion_match          boolean not null default false,
  -- Outcome
  rejection_reason         text,
  meeting_at               timestamptz,
  meeting_completed_at     timestamptz,
  qualified_at             timestamptz,
  deal_closed_at           timestamptz,
  proposed_at              timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (campaign_id, prospect_id),
  check (not has_conflict or coalesce(char_length(conflict_details), 0) >= 10)
);
create index on public.introductions (scout_id, status);
create index on public.introductions (org_id, status);
create index on public.introductions (campaign_id, status);
create trigger introductions_touch before update on public.introductions
  for each row execute function public.touch_updated_at();

create table public.introduction_events (
  id               bigint generated always as identity primary key,
  introduction_id  uuid not null references public.introductions (id) on delete cascade,
  from_status      public.introduction_status,
  to_status        public.introduction_status,
  from_deal_stage  public.deal_stage,
  to_deal_stage    public.deal_stage,
  actor_id         uuid references public.profiles (id),
  actor_kind       text not null,
  note             text,
  created_at       timestamptz not null default now()
);
create index on public.introduction_events (introduction_id, created_at);

-- =============================================================================
-- Messaging, notifications, disputes, reputation, risk
-- =============================================================================
create table public.message_threads (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations (id),
  scout_id         uuid not null references public.profiles (id),
  campaign_id      uuid references public.campaigns (id),
  introduction_id  uuid references public.introductions (id),
  created_at       timestamptz not null default now()
);

create table public.messages (
  id          bigint generated always as identity primary key,
  thread_id   uuid not null references public.message_threads (id) on delete cascade,
  sender_id   uuid not null references public.profiles (id),
  body        text not null check (char_length(body) between 1 and 8000),
  created_at  timestamptz not null default now()
);
create index on public.messages (thread_id, created_at);

create table public.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null,
  payload     jsonb not null default '{}',
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, read_at);

-- Disputes and fraud reports. Any party to an introduction can open one.
create table public.disputes (
  id               uuid primary key default gen_random_uuid(),
  introduction_id  uuid references public.introductions (id),
  raised_by        uuid not null references public.profiles (id),
  kind             public.dispute_kind not null,
  status           public.dispute_status not null default 'open',
  description      text not null check (char_length(description) between 20 and 8000),
  resolution       text,
  resolved_by      uuid references public.profiles (id),
  resolved_at      timestamptz,
  created_at       timestamptz not null default now()
);

create table public.reputation_events (
  id               bigint generated always as identity primary key,
  scout_id         uuid not null references public.profiles (id),
  introduction_id  uuid references public.introductions (id),
  kind             text not null,
  points           integer not null,
  created_at       timestamptz not null default now()
);

create table public.risk_flags (
  id           uuid primary key default gen_random_uuid(),
  entity_type  text not null,
  entity_id    uuid not null,
  reason       text not null,
  severity     public.risk_severity not null default 'low',
  status       text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  reviewed_by  uuid references public.profiles (id),
  created_at   timestamptz not null default now()
);

-- =============================================================================
-- Simulated payment ledger (no real money moves until Stripe Connect is approved)
-- Each payable event produces three lines that sum to zero.
-- =============================================================================
create table public.ledger_entries (
  id               bigint generated always as identity primary key,
  introduction_id  uuid not null references public.introductions (id),
  org_id           uuid not null references public.organizations (id),
  scout_id         uuid references public.profiles (id),
  kind             public.reward_kind not null,
  account          public.ledger_account not null,
  amount_cents     bigint not null,          -- company_payable is negative
  currency         char(3) not null default 'USD',
  status           public.ledger_status not null default 'pending',
  memo             text,
  approved_by      uuid references public.profiles (id),
  approved_at      timestamptz,
  paid_at          timestamptz,
  external_ref     text,                     -- future Stripe transfer id
  created_at       timestamptz not null default now()
);
create index on public.ledger_entries (scout_id, status);
create index on public.ledger_entries (org_id, status);
create unique index ledger_one_event on public.ledger_entries (introduction_id, kind, account);

-- =============================================================================
-- Audit log (append-only; no UPDATE/DELETE policy exists for anyone)
-- =============================================================================
create table public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id),
  action       text not null,
  entity_type  text not null,
  entity_id    text,
  org_id       uuid references public.organizations (id),
  metadata     jsonb not null default '{}',
  created_at   timestamptz not null default now()
);
create index on public.audit_logs (entity_type, entity_id);
create index on public.audit_logs (created_at desc);

-- =============================================================================
-- Authorisation helpers
-- SECURITY DEFINER so policies can check other tables without recursive RLS.
-- =============================================================================
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and platform_role = 'admin');
$$;

create or replace function public.is_org_member(p_org uuid, p_roles public.org_role[] default null)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from organization_members m
    where m.org_id = p_org and m.user_id = auth.uid()
      and (p_roles is null or m.role = any (p_roles))
  );
$$;

create or replace function public.campaign_org(p_campaign uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select org_id from campaigns where id = p_campaign;
$$;

create or replace function public.owns_prospect(p_prospect uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from prospects where id = p_prospect and scout_id = auth.uid());
$$;

-- A company member may read a prospect's identity only after that prospect has
-- confirmed consent for that company.
create or replace function public.company_can_view_prospect(p_prospect uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from introductions i
    join prospect_consents c on c.id = i.consent_id
    where i.prospect_id = p_prospect and c.status = 'granted' and public.is_org_member(i.org_id)
  );
$$;

create or replace function public.is_party_to_introduction(p_intro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from introductions i
    where i.id = p_intro and (i.scout_id = auth.uid() or public.is_org_member(i.org_id))
  );
$$;

create or replace function public.write_audit(
  p_action text, p_entity_type text, p_entity_id text, p_org uuid, p_meta jsonb default '{}'
) returns void
language sql security definer set search_path = public as $$
  insert into audit_logs (actor_id, action, entity_type, entity_id, org_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_org, coalesce(p_meta, '{}'));
$$;

create or replace function public.is_privileged_context() returns boolean
language sql stable as $$
  select coalesce(current_setting('app.privileged', true), '') = 'on'
      or coalesce(auth.role(), '') = 'service_role';
$$;

-- =============================================================================
-- Guard triggers: block clients from changing privileged columns directly.
-- Privileged functions set `app.privileged = on` for their transaction.
-- =============================================================================
create or replace function public.guard_profile_update() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() or public.is_admin() then return new; end if;
  if new.platform_role is distinct from old.platform_role
     or new.account_type is distinct from old.account_type then
    raise exception 'protected profile field';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.guard_verification_fields() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
    new.verified_at := null;
    new.verified_by := null;
    return new;
  end if;
  if new.verification_status is distinct from old.verification_status
     or new.verified_at is distinct from old.verified_at
     or new.verified_by is distinct from old.verified_by then
    raise exception 'verification fields can only be changed by an administrator';
  end if;
  return new;
end $$;
create trigger organizations_guard before insert or update on public.organizations
  for each row execute function public.guard_verification_fields();

create or replace function public.guard_scout_profile() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
    new.verified_at := null; new.verified_by := null;
    new.reputation_score := 0; new.introductions_count := 0;
    new.meetings_count := 0; new.deals_count := 0;
    return new;
  end if;
  if (new.verification_status, new.verified_at, new.reputation_score,
      new.introductions_count, new.meetings_count, new.deals_count)
     is distinct from
     (old.verification_status, old.verified_at, old.reputation_score,
      old.introductions_count, old.meetings_count, old.deals_count) then
    raise exception 'protected scout profile field';
  end if;
  return new;
end $$;
create trigger scout_profiles_guard before insert or update on public.scout_profiles
  for each row execute function public.guard_scout_profile();

-- New campaigns start as drafts and take the platform's current fee.
create or replace function public.prepare_new_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
declare fs fee_schedules%rowtype;
begin
  if not public.is_privileged_context() then
    new.status := 'draft';
    new.published_at := null;
    new.reviewed_by := null;
  end if;
  select * into fs from fee_schedules where is_default limit 1;
  if fs.id is null then raise exception 'no default fee schedule configured'; end if;
  new.fee_schedule_id   := fs.id;
  new.platform_fee_bps  := fs.platform_fee_bps;
  new.meeting_fee_cents := public.split_fee(new.meeting_bounty_cents, fs.platform_fee_bps, fs.min_platform_fee_cents);
  new.deal_fee_cents    := case when new.deal_bonus_cents is null then null
                                else public.split_fee(new.deal_bonus_cents, fs.platform_fee_bps, fs.min_platform_fee_cents) end;
  if new.meeting_fee_cents > new.meeting_bounty_cents then
    raise exception 'meeting bounty is below the minimum platform fee';
  end if;
  return new;
end $$;
create trigger campaigns_prepare before insert on public.campaigns
  for each row execute function public.prepare_new_campaign();

create or replace function public.guard_campaign_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare fs fee_schedules%rowtype;
begin
  if public.is_privileged_context() or public.is_admin() then return new; end if;
  -- Companies may move draft <-> review, and active <-> paused / closed.
  if new.status is distinct from old.status and not (
       (old.status = 'draft'          and new.status = 'pending_review')
    or (old.status = 'pending_review' and new.status = 'draft')
    or (old.status = 'rejected'       and new.status = 'draft')
    or (old.status = 'active'         and new.status in ('paused', 'closed'))
    or (old.status = 'paused'         and new.status in ('active', 'closed'))
  ) then
    raise exception 'campaign status change % -> % requires an administrator', old.status, new.status;
  end if;
  if new.org_id is distinct from old.org_id
     or new.published_at is distinct from old.published_at
     or new.reviewed_by is distinct from old.reviewed_by
     or new.fee_schedule_id is distinct from old.fee_schedule_id then
    raise exception 'protected campaign field';
  end if;
  if old.published_at is not null then
    -- Economics are frozen once published; budget and cap can only grow.
    if (new.meeting_bounty_cents, new.deal_bonus_cents, new.platform_fee_bps, new.meeting_fee_cents,
        new.deal_fee_cents, new.ownership_window_days)
       is distinct from
       (old.meeting_bounty_cents, old.deal_bonus_cents, old.platform_fee_bps, old.meeting_fee_cents,
        old.deal_fee_cents, old.ownership_window_days) then
      raise exception 'campaign rewards are locked after publication';
    end if;
    if new.budget_cents < old.budget_cents or new.max_introductions < old.max_introductions then
      raise exception 'budget and introduction cap can only be increased after publication';
    end if;
  else
    -- Drafts are repriced from the current default fee schedule.
    select * into fs from fee_schedules where is_default limit 1;
    new.fee_schedule_id   := fs.id;
    new.platform_fee_bps  := fs.platform_fee_bps;
    new.meeting_fee_cents := public.split_fee(new.meeting_bounty_cents, fs.platform_fee_bps, fs.min_platform_fee_cents);
    new.deal_fee_cents    := case when new.deal_bonus_cents is null then null
                                  else public.split_fee(new.deal_bonus_cents, fs.platform_fee_bps, fs.min_platform_fee_cents) end;
  end if;
  return new;
end $$;
create trigger campaigns_guard before update on public.campaigns
  for each row execute function public.guard_campaign_update();

-- =============================================================================
-- Introduction lifecycle — the ONLY way to change an introduction's status.
-- Mirrors src/lib/domain/introduction-status.ts; a test compares every pair.
-- =============================================================================
create or replace function public.company_transition_allowed(
  p_from public.introduction_status, p_to public.introduction_status
) returns boolean
language sql immutable as $$
  select (p_from::text, p_to::text) in (
      ('proposed','under_review'), ('proposed','approved'), ('proposed','rejected'), ('proposed','duplicate'),
      ('under_review','approved'), ('under_review','rejected'), ('under_review','duplicate'),
      ('introduction_made','meeting_scheduled'),
      ('meeting_scheduled','meeting_completed'), ('meeting_scheduled','meeting_canceled'), ('meeting_scheduled','no_show'),
      ('meeting_canceled','meeting_scheduled'),
      ('meeting_completed','rejected'),
      ('qualification_verified','disputed'), ('reward_approved','disputed')
  );
$$;

create or replace function public.introduction_transition_allowed(
  p_from public.introduction_status, p_to public.introduction_status, p_actor text
) returns boolean
language sql immutable as $$
  select case
    when p_actor = 'company' then public.company_transition_allowed(p_from, p_to)
    when p_actor = 'scout' then (p_from::text, p_to::text) in (
      ('proposed','withdrawn'), ('under_review','withdrawn'), ('approved','withdrawn'),
      ('consent_confirmed','introduction_made'), ('consent_confirmed','withdrawn'),
      ('introduction_made','meeting_scheduled'), ('introduction_made','withdrawn'),
      ('meeting_scheduled','meeting_canceled'), ('meeting_scheduled','withdrawn'),
      ('meeting_canceled','meeting_scheduled'), ('meeting_canceled','withdrawn'),
      ('rejected','disputed'), ('duplicate','disputed'), ('no_show','disputed')
    )
    when p_actor = 'system' then (p_from::text, p_to::text) in (
      ('approved','consent_confirmed'), ('approved','withdrawn')
    )
    when p_actor = 'admin' then
      public.company_transition_allowed(p_from, p_to)
      or (p_from::text, p_to::text) in (
        ('meeting_completed','qualification_verified'),
        ('qualification_verified','reward_approved'),
        ('reward_approved','reward_paid'),
        ('disputed','meeting_completed'), ('disputed','qualification_verified'),
        ('disputed','rejected'), ('disputed','duplicate')
      )
      or (p_to = 'rejected' and p_from not in ('reward_approved','reward_paid','rejected','duplicate','withdrawn'))
    else false
  end;
$$;

create or replace function public.deal_transition_allowed(
  p_status public.introduction_status, p_from public.deal_stage, p_to public.deal_stage, p_actor text
) returns boolean
language sql immutable as $$
  select p_actor in ('company', 'admin')
     and p_status in ('meeting_completed','qualification_verified','reward_approved','reward_paid')
     and (p_from::text, p_to::text) in (
       ('none','opportunity_created'),
       ('opportunity_created','closed_won'), ('opportunity_created','closed_lost')
     );
$$;

-- Approved-or-later introductions that hold a slot in the campaign budget.
create or replace function public.campaign_committed_count(p_campaign uuid, p_except uuid default null)
returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from introductions
   where campaign_id = p_campaign
     and (p_except is null or id <> p_except)
     and status in ('approved','consent_confirmed','introduction_made','meeting_scheduled','meeting_canceled',
                    'meeting_completed','qualification_verified','reward_approved','reward_paid','disputed');
$$;

create or replace function public.campaign_has_capacity(p_campaign uuid, p_except uuid default null)
returns boolean
language sql stable security definer set search_path = public as $$
  select c.max_introductions > public.campaign_committed_count(c.id, p_except)
     and (public.campaign_committed_count(c.id, p_except) + 1) * c.meeting_bounty_cents <= c.budget_cents
    from campaigns c where c.id = p_campaign;
$$;

create or replace function public.transition_introduction(
  p_intro uuid, p_to public.introduction_status, p_note text default null,
  p_meeting_at timestamptz default null
) returns public.introductions
language plpgsql security definer set search_path = public as $$
declare
  i       introductions%rowtype;
  c       campaigns%rowtype;
  actor   text;
  v_from  public.introduction_status;
  v_consent uuid;
begin
  select * into i from introductions where id = p_intro for update;
  if not found then raise exception 'introduction not found'; end if;
  select * into c from campaigns where id = i.campaign_id;
  v_from := i.status;

  if public.is_admin() then
    actor := 'admin';
  elsif public.is_org_member(i.org_id, array['owner','admin','seller']::org_role[]) then
    actor := 'company';
  elsif i.scout_id = auth.uid() then
    actor := 'scout';
  else
    raise exception 'not authorised';
  end if;

  if not public.introduction_transition_allowed(i.status, p_to, actor) then
    raise exception 'transition % -> % not allowed for %', i.status, p_to, actor;
  end if;
  if p_to in ('rejected','duplicate','disputed') and coalesce(trim(p_note), '') = '' then
    raise exception 'a reason is required';
  end if;
  if p_to = 'approved' and not public.campaign_has_capacity(c.id, i.id) then
    raise exception 'campaign budget or introduction cap reached';
  end if;
  if p_to = 'meeting_scheduled' and p_meeting_at is null then
    raise exception 'a meeting time is required';
  end if;

  perform set_config('app.privileged', 'on', true);

  -- Company approval opens the prospect's consent request (double opt-in step 2).
  if p_to = 'approved' then
    insert into prospect_consents (prospect_id, org_id, consent_text_version)
    values (i.prospect_id, i.org_id,
            coalesce((select value #>> '{}' from platform_settings where key = 'consent_text_version'), 'v1'))
    returning id into v_consent;
    i.consent_id := v_consent;
  end if;

  update introductions set
    status               = p_to,
    consent_id           = i.consent_id,
    rejection_reason     = case when p_to in ('rejected','duplicate') then p_note else rejection_reason end,
    meeting_at           = case when p_to = 'meeting_scheduled' then p_meeting_at else meeting_at end,
    meeting_completed_at = case when p_to = 'meeting_completed' then now() else meeting_completed_at end,
    qualified_at         = case when p_to = 'qualification_verified' then now() else qualified_at end
  where id = i.id
  returning * into i;

  insert into introduction_events (introduction_id, from_status, to_status, actor_id, actor_kind, note)
  values (i.id, v_from, p_to, auth.uid(), actor, p_note);

  -- Money is created only once the meeting is verified (never for contact details).
  if p_to = 'qualification_verified' then
    insert into ledger_entries (introduction_id, org_id, scout_id, kind, account, amount_cents, memo) values
      (i.id, i.org_id, null,       'meeting', 'company_payable',  -c.meeting_bounty_cents,      'Qualified meeting'),
      (i.id, i.org_id, i.scout_id, 'meeting', 'scout_payable',     c.scout_meeting_reward_cents, 'Scout meeting reward'),
      (i.id, i.org_id, null,       'meeting', 'platform_revenue',  c.meeting_fee_cents,          'Platform fee')
    on conflict (introduction_id, kind, account) do update set status = 'pending';
  end if;
  -- Count the meeting once, even if it is re-verified after a dispute.
  if p_to = 'qualification_verified' and not exists (
       select 1 from reputation_events where introduction_id = i.id and kind = 'qualified_meeting') then
    update scout_profiles set meetings_count = meetings_count + 1,
                              reputation_score = reputation_score + 50 where user_id = i.scout_id;
    insert into reputation_events (scout_id, introduction_id, kind, points) values (i.scout_id, i.id, 'qualified_meeting', 50);
  end if;
  if p_to = 'reward_approved' then
    update ledger_entries set status = 'approved', approved_by = auth.uid(), approved_at = now()
     where introduction_id = i.id and kind = 'meeting' and status = 'pending';
  elsif p_to = 'reward_paid' then
    update ledger_entries set status = 'paid', paid_at = now()
     where introduction_id = i.id and kind = 'meeting' and status = 'approved';
  elsif p_to in ('rejected','duplicate') then
    update ledger_entries set status = 'void'
     where introduction_id = i.id and kind = 'meeting' and status in ('pending','approved');
  elsif p_to = 'approved' then
    update scout_profiles set reputation_score = reputation_score + 5 where user_id = i.scout_id;
    insert into reputation_events (scout_id, introduction_id, kind, points) values (i.scout_id, i.id, 'approved', 5);
  end if;

  perform write_audit('introduction.' || p_to, 'introduction', i.id::text, i.org_id,
                      jsonb_build_object('from', v_from, 'note', p_note, 'actor', actor));
  return i;
end $$;

-- Sales outcome track. Closed-won with a deal bonus creates a pending bonus.
create or replace function public.set_deal_stage(p_intro uuid, p_to public.deal_stage, p_note text default null)
returns public.introductions
language plpgsql security definer set search_path = public as $$
declare
  i      introductions%rowtype;
  c      campaigns%rowtype;
  actor  text;
  v_from public.deal_stage;
begin
  select * into i from introductions where id = p_intro for update;
  if not found then raise exception 'introduction not found'; end if;
  select * into c from campaigns where id = i.campaign_id;
  v_from := i.deal_stage;
  if public.is_admin() then actor := 'admin';
  elsif public.is_org_member(i.org_id, array['owner','admin','seller']::org_role[]) then actor := 'company';
  else raise exception 'not authorised';
  end if;
  if not public.deal_transition_allowed(i.status, i.deal_stage, p_to, actor) then
    raise exception 'deal stage % -> % not allowed', i.deal_stage, p_to;
  end if;

  perform set_config('app.privileged', 'on', true);
  update introductions set deal_stage = p_to,
    deal_closed_at = case when p_to in ('closed_won','closed_lost') then now() else deal_closed_at end
  where id = i.id returning * into i;
  insert into introduction_events (introduction_id, from_deal_stage, to_deal_stage, actor_id, actor_kind, note)
  values (i.id, v_from, p_to, auth.uid(), actor, p_note);

  if p_to = 'closed_won' then
    update scout_profiles set deals_count = deals_count + 1,
                              reputation_score = reputation_score + 100 where user_id = i.scout_id;
    insert into reputation_events (scout_id, introduction_id, kind, points) values (i.scout_id, i.id, 'closed_won', 100);
    if c.deal_bonus_cents is not null then
      insert into ledger_entries (introduction_id, org_id, scout_id, kind, account, amount_cents, memo) values
        (i.id, i.org_id, null,       'deal_bonus', 'company_payable',  -c.deal_bonus_cents,      'Closed-deal bonus'),
        (i.id, i.org_id, i.scout_id, 'deal_bonus', 'scout_payable',     c.scout_deal_reward_cents, 'Scout deal bonus'),
        (i.id, i.org_id, null,       'deal_bonus', 'platform_revenue',  c.deal_fee_cents,          'Platform fee');
    end if;
  end if;
  perform write_audit('introduction.deal.' || p_to, 'introduction', i.id::text, i.org_id,
                      jsonb_build_object('from', v_from, 'note', p_note));
  return i;
end $$;

-- Admin approval and (simulated) payment of a closed-deal bonus.
create or replace function public.settle_deal_bonus(p_intro uuid, p_to public.ledger_status)
returns void
language plpgsql security definer set search_path = public as $$
declare v_org uuid; n integer;
begin
  if not public.is_admin() then raise exception 'not authorised'; end if;
  if p_to = 'approved' then
    update ledger_entries set status = 'approved', approved_by = auth.uid(), approved_at = now()
     where introduction_id = p_intro and kind = 'deal_bonus' and status = 'pending';
  elsif p_to = 'paid' then
    update ledger_entries set status = 'paid', paid_at = now()
     where introduction_id = p_intro and kind = 'deal_bonus' and status = 'approved';
  elsif p_to = 'void' then
    update ledger_entries set status = 'void'
     where introduction_id = p_intro and kind = 'deal_bonus' and status in ('pending','approved');
  else
    raise exception 'unsupported ledger status %', p_to;
  end if;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'no deal bonus in a state that allows this'; end if;
  select org_id into v_org from introductions where id = p_intro;
  perform write_audit('ledger.deal_bonus.' || p_to, 'introduction', p_intro::text, v_org, '{}');
end $$;

-- The prospect's response to their confirmation link. Called by the server
-- (service role) after it has checked the link token; the prospect has no account.
create or replace function public.record_prospect_consent(
  p_intro uuid, p_accept boolean, p_relationship_confirmed boolean, p_evidence jsonb default '{}'
) returns public.introductions
language plpgsql security definer set search_path = public as $$
declare
  i introductions%rowtype;
  v_to public.introduction_status;
begin
  if not public.is_privileged_context() then raise exception 'not authorised'; end if;
  select * into i from introductions where id = p_intro for update;
  if not found or i.consent_id is null then raise exception 'no consent request for this introduction'; end if;
  v_to := case when p_accept and p_relationship_confirmed then 'consent_confirmed'::introduction_status
               else 'withdrawn'::introduction_status end;
  if not public.introduction_transition_allowed(i.status, v_to, 'system') then
    raise exception 'introduction is not awaiting the prospect';
  end if;
  perform set_config('app.privileged', 'on', true);
  update prospect_consents set
    status = case when p_accept then 'granted'::consent_status else 'declined'::consent_status end,
    relationship_confirmed = p_relationship_confirmed,
    responded_at = now(), evidence = coalesce(p_evidence, '{}')
  where id = i.consent_id and status = 'requested';
  if not found then raise exception 'consent request is no longer open'; end if;
  update introductions set status = v_to where id = i.id returning * into i;
  insert into introduction_events (introduction_id, from_status, to_status, actor_kind, note)
  values (i.id, 'approved', v_to, 'system',
          case when v_to = 'consent_confirmed' then 'Prospect confirmed the introduction and the relationship'
               when p_accept then 'Prospect did not recognise the relationship'
               else 'Prospect declined' end);
  if p_accept and not p_relationship_confirmed then
    insert into risk_flags (entity_type, entity_id, reason, severity)
    values ('introduction', i.id, 'Prospect did not confirm the stated relationship', 'high');
  end if;
  perform write_audit('introduction.consent.' || case when p_accept then 'granted' else 'declined' end,
                      'introduction', i.id::text, i.org_id, '{}');
  return i;
end $$;

-- Server-controlled fields on a new introduction: snapshot, attribution,
-- duplicate and exclusion checks, per-Scout and budget limits.
create or replace function public.prepare_new_introduction() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c        campaigns%rowtype;
  p        prospects%rowtype;
  v_dup    uuid;
  v_active integer;
begin
  select * into c from campaigns where id = new.campaign_id;
  if c.status <> 'active' or c.expires_at <= now() then
    raise exception 'campaign is not accepting introductions';
  end if;
  if not public.campaign_has_capacity(c.id) then
    raise exception 'campaign budget or introduction cap reached';
  end if;
  if exists (select 1 from organization_members where org_id = c.org_id and user_id = new.scout_id) then
    raise exception 'members of a company cannot earn rewards on its own campaigns';
  end if;
  select * into p from prospects where id = new.prospect_id;
  if p.scout_id <> new.scout_id then raise exception 'prospect belongs to another Scout'; end if;
  if p.erased_at is not null then raise exception 'prospect record has been erased'; end if;

  new.org_id := c.org_id;
  new.status := 'proposed';
  new.deal_stage := 'none';
  new.consent_id := null;
  new.proposed_at := now();
  new.attested_at := now();
  new.ownership_expires_at := now() + make_interval(days => c.ownership_window_days);
  new.rejection_reason := null;
  new.meeting_at := null; new.meeting_completed_at := null; new.qualified_at := null; new.deal_closed_at := null;
  new.prospect_title := p.title;
  new.prospect_company := p.company_name;
  new.prospect_company_domain := public.normalize_domain(p.company_domain);
  new.prospect_company_size := p.company_size;
  new.prospect_industry := p.industry;

  select count(*) into v_active from introductions
   where campaign_id = new.campaign_id and scout_id = new.scout_id
     and status not in ('rejected','duplicate','withdrawn','reward_paid','no_show');
  if v_active >= c.max_active_per_scout then
    raise exception 'limit of active introductions reached for this campaign';
  end if;

  -- Earliest live claim on the same person (any identifier) at this company.
  select x.id into v_dup
    from introductions x
    join prospect_identifiers other on other.prospect_id = x.prospect_id
    join prospect_identifiers mine  on mine.value_hash = other.value_hash
   where mine.prospect_id = new.prospect_id
     and x.org_id = c.org_id
     and x.prospect_id <> new.prospect_id
     and x.status not in ('withdrawn','duplicate')
     and x.ownership_expires_at > now()
   order by x.proposed_at asc
   limit 1;
  new.duplicate_of := v_dup;
  new.is_flagged_duplicate := v_dup is not null;

  new.exclusion_match := exists (
    select 1 from account_exclusions e
     where e.org_id = c.org_id and new.prospect_company_domain is not null
       and (new.prospect_company_domain = e.domain::text
            or new.prospect_company_domain like '%.' || e.domain::text)
  );
  return new;
end $$;
create trigger introductions_prepare before insert on public.introductions
  for each row execute function public.prepare_new_introduction();

create or replace function public.log_introduction_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into introduction_events (introduction_id, from_status, to_status, actor_id, actor_kind, note)
  values (new.id, null, new.status, auth.uid(), 'scout', 'Introduction proposed');
  perform set_config('app.privileged', 'on', true);
  update scout_profiles set introductions_count = introductions_count + 1 where user_id = new.scout_id;
  if new.is_flagged_duplicate then
    insert into risk_flags (entity_type, entity_id, reason, severity)
    values ('introduction', new.id, 'Possible duplicate of an earlier introduction', 'medium');
  end if;
  return new;
end $$;
create trigger introductions_log_insert after insert on public.introductions
  for each row execute function public.log_introduction_insert();

create or replace function public.guard_introduction_update() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() then return new; end if;
  if (new.status, new.deal_stage, new.consent_id, new.ownership_expires_at, new.duplicate_of,
      new.is_flagged_duplicate, new.exclusion_match, new.scout_id, new.prospect_id, new.campaign_id,
      new.org_id, new.prospect_title, new.prospect_company, new.prospect_company_domain,
      new.meeting_at, new.meeting_completed_at, new.qualified_at, new.proposed_at)
     is distinct from
     (old.status, old.deal_stage, old.consent_id, old.ownership_expires_at, old.duplicate_of,
      old.is_flagged_duplicate, old.exclusion_match, old.scout_id, old.prospect_id, old.campaign_id,
      old.org_id, old.prospect_title, old.prospect_company, old.prospect_company_domain,
      old.meeting_at, old.meeting_completed_at, old.qualified_at, old.proposed_at) then
    raise exception 'use transition_introduction() to change introduction state';
  end if;
  return new;
end $$;
create trigger introductions_guard before update on public.introductions
  for each row execute function public.guard_introduction_update();

-- Duplicate pre-check that reveals only yes/no, never who owns the prospect.
create or replace function public.prospect_is_claimed_at_org(p_org uuid, p_hashes text[])
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from introductions x
    join prospect_identifiers pi on pi.prospect_id = x.prospect_id
    where x.org_id = p_org and pi.value_hash = any (p_hashes)
      and x.ownership_expires_at > now()
      and x.status not in ('withdrawn','duplicate')
      and x.scout_id <> auth.uid()
  );
$$;

-- =============================================================================
-- Admin review functions (each writes an audit record)
-- =============================================================================
create or replace function public.review_campaign(p_campaign uuid, p_approve boolean, p_note text default null)
returns public.campaigns
language plpgsql security definer set search_path = public as $$
declare c campaigns%rowtype;
begin
  if not public.is_admin() then raise exception 'not authorised'; end if;
  if not p_approve and coalesce(trim(p_note), '') = '' then
    raise exception 'a note is required when requesting changes';
  end if;
  perform set_config('app.privileged', 'on', true);
  update campaigns set
    status       = case when p_approve then 'active'::campaign_status else 'rejected'::campaign_status end,
    published_at = case when p_approve then coalesce(published_at, now()) else published_at end,
    reviewed_by  = auth.uid(),
    review_note  = p_note
  where id = p_campaign and status = 'pending_review'
  returning * into c;
  if not found then raise exception 'campaign is not awaiting review'; end if;
  perform write_audit(case when p_approve then 'campaign.approved' else 'campaign.rejected' end,
                      'campaign', c.id::text, c.org_id, jsonb_build_object('note', p_note));
  return c;
end $$;

create or replace function public.set_verification(
  p_entity text, p_id uuid, p_status public.verification_status, p_note text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorised'; end if;
  perform set_config('app.privileged', 'on', true);
  if p_entity = 'organization' then
    update organizations set verification_status = p_status,
      verified_at = case when p_status = 'verified' then now() end, verified_by = auth.uid()
    where id = p_id;
  elsif p_entity = 'scout' then
    update scout_profiles set verification_status = p_status,
      verified_at = case when p_status = 'verified' then now() end, verified_by = auth.uid()
    where user_id = p_id;
  else
    raise exception 'unknown entity %', p_entity;
  end if;
  perform write_audit(p_entity || '.verification.' || p_status, p_entity, p_id::text, null,
                      jsonb_build_object('note', p_note));
end $$;

-- Lock down: anonymous visitors can call none of the privileged functions.
revoke execute on function public.transition_introduction(uuid, public.introduction_status, text, timestamptz) from public, anon;
revoke execute on function public.set_deal_stage(uuid, public.deal_stage, text) from public, anon;
revoke execute on function public.settle_deal_bonus(uuid, public.ledger_status) from public, anon;
revoke execute on function public.record_prospect_consent(uuid, boolean, boolean, jsonb) from public, anon, authenticated;
revoke execute on function public.review_campaign(uuid, boolean, text) from public, anon;
revoke execute on function public.set_verification(text, uuid, public.verification_status, text) from public, anon;
revoke execute on function public.write_audit(text, text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.transition_introduction(uuid, public.introduction_status, text, timestamptz) to authenticated;
grant execute on function public.set_deal_stage(uuid, public.deal_stage, text) to authenticated;
grant execute on function public.settle_deal_bonus(uuid, public.ledger_status) to authenticated;
grant execute on function public.record_prospect_consent(uuid, boolean, boolean, jsonb) to service_role;
grant execute on function public.review_campaign(uuid, boolean, text) to authenticated;
grant execute on function public.set_verification(text, uuid, public.verification_status, text) to authenticated;

-- =============================================================================
-- Row-level security
-- =============================================================================
alter table public.profiles                 enable row level security;
alter table public.organizations            enable row level security;
alter table public.organization_members     enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.scout_profiles           enable row level security;
alter table public.scout_experience         enable row level security;
alter table public.fee_schedules            enable row level security;
alter table public.platform_settings        enable row level security;
alter table public.campaigns                enable row level security;
alter table public.campaign_target_accounts enable row level security;
alter table public.account_exclusions       enable row level security;
alter table public.saved_campaigns          enable row level security;
alter table public.prospects                enable row level security;
alter table public.prospect_identifiers     enable row level security;
alter table public.prospect_consents        enable row level security;
alter table public.data_requests            enable row level security;
alter table public.introductions            enable row level security;
alter table public.introduction_events      enable row level security;
alter table public.message_threads          enable row level security;
alter table public.messages                 enable row level security;
alter table public.notifications            enable row level security;
alter table public.disputes                 enable row level security;
alter table public.reputation_events        enable row level security;
alter table public.risk_flags               enable row level security;
alter table public.ledger_entries           enable row level security;
alter table public.audit_logs               enable row level security;

-- profiles: signed-in users see names; you edit only yourself.
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid() and platform_role = 'user');
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin());

-- companies: public directory; owners/admins edit.
create policy orgs_read   on public.organizations for select using (true);
create policy orgs_insert on public.organizations for insert to authenticated with check (created_by = auth.uid());
create policy orgs_update on public.organizations for update to authenticated
  using (public.is_org_member(id, array['owner','admin']::org_role[]) or public.is_admin());

create policy members_read on public.organization_members for select to authenticated
  using (user_id = auth.uid() or public.is_org_member(org_id) or public.is_admin());
create policy members_write on public.organization_members for all to authenticated
  using (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin())
  with check (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin());
create policy members_bootstrap on public.organization_members for insert to authenticated
  with check (
    user_id = auth.uid() and role = 'owner'
    and exists (select 1 from organizations o where o.id = org_id and o.created_by = auth.uid())
    and not exists (select 1 from organization_members m where m.org_id = organization_members.org_id)
  );

create policy invites_rw on public.organization_invitations for all to authenticated
  using (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin())
  with check (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin());

-- Scout profiles and experience: public; edit your own.
create policy scouts_read   on public.scout_profiles for select using (true);
create policy scouts_insert on public.scout_profiles for insert to authenticated with check (user_id = auth.uid());
create policy scouts_update on public.scout_profiles for update to authenticated using (user_id = auth.uid() or public.is_admin());
create policy experience_read on public.scout_experience for select using (true);
create policy experience_own  on public.scout_experience for all to authenticated
  using (scout_id = auth.uid()) with check (scout_id = auth.uid());

-- configuration: readable by signed-in users, writable by admins.
create policy fees_read  on public.fee_schedules for select to authenticated using (true);
create policy fees_write on public.fee_schedules for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy settings_read  on public.platform_settings for select to authenticated using (true);
create policy settings_write on public.platform_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- campaigns: anyone sees live ones; company members see all of theirs.
create policy campaigns_read on public.campaigns for select
  using (status in ('active','paused','closed') or public.is_org_member(org_id) or public.is_admin());
create policy campaigns_insert on public.campaigns for insert to authenticated
  with check (created_by = auth.uid() and public.is_org_member(org_id, array['owner','admin','seller']::org_role[]));
create policy campaigns_update on public.campaigns for update to authenticated
  using (public.is_org_member(org_id, array['owner','admin','seller']::org_role[]) or public.is_admin());

create policy targets_read on public.campaign_target_accounts for select
  using (exists (select 1 from campaigns c where c.id = campaign_id));   -- inherits campaigns RLS
create policy targets_write on public.campaign_target_accounts for all to authenticated
  using (public.is_org_member(public.campaign_org(campaign_id), array['owner','admin','seller']::org_role[]))
  with check (public.is_org_member(public.campaign_org(campaign_id), array['owner','admin','seller']::org_role[]));

create policy exclusions_company on public.account_exclusions for all to authenticated
  using (public.is_org_member(org_id) or public.is_admin())
  with check (public.is_org_member(org_id, array['owner','admin','seller']::org_role[]));

create policy saved_rw on public.saved_campaigns for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- prospects: the owning Scout; admins; a company ONLY after that prospect consented.
create policy prospects_scout on public.prospects for all to authenticated
  using (scout_id = auth.uid()) with check (scout_id = auth.uid());
create policy prospects_admin on public.prospects for select to authenticated using (public.is_admin());
create policy prospects_company on public.prospects for select to authenticated
  using (public.company_can_view_prospect(id));

create policy identifiers_scout on public.prospect_identifiers for all to authenticated
  using (public.owns_prospect(prospect_id)) with check (public.owns_prospect(prospect_id));

-- Consents are written only by privileged functions.
create policy consents_read on public.prospect_consents for select to authenticated using (
  public.owns_prospect(prospect_id) or public.is_org_member(org_id) or public.is_admin()
);

create policy data_requests_admin on public.data_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- introductions: the Scout; members of the company (identity stays in prospects); admins.
create policy intros_scout_read on public.introductions for select to authenticated using (scout_id = auth.uid());
create policy intros_company_read on public.introductions for select to authenticated using (public.is_org_member(org_id));
create policy intros_admin_read on public.introductions for select to authenticated using (public.is_admin());
create policy intros_insert on public.introductions for insert to authenticated with check (
  scout_id = auth.uid()
  and public.owns_prospect(prospect_id)
  and exists (select 1 from scout_profiles sp where sp.user_id = auth.uid() and sp.verification_status = 'verified')
);
-- Scouts may edit their own wording; every state change goes through transition_introduction().
create policy intros_update on public.introductions for update to authenticated using (scout_id = auth.uid());

create policy events_read on public.introduction_events for select to authenticated using (
  exists (select 1 from introductions i where i.id = introduction_id)   -- inherits introductions RLS
);

-- messaging
create policy threads_rw on public.message_threads for all to authenticated
  using (scout_id = auth.uid() or public.is_org_member(org_id) or public.is_admin())
  with check (scout_id = auth.uid() or public.is_org_member(org_id));
create policy messages_read on public.messages for select to authenticated using (
  exists (select 1 from message_threads t where t.id = thread_id)
);
create policy messages_insert on public.messages for insert to authenticated with check (
  sender_id = auth.uid() and exists (select 1 from message_threads t where t.id = thread_id)
);

create policy notifications_own  on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_mark on public.notifications for update to authenticated using (user_id = auth.uid());

-- disputes and fraud reports
create policy disputes_read on public.disputes for select to authenticated using (
  raised_by = auth.uid() or public.is_admin()
  or (introduction_id is not null and public.is_party_to_introduction(introduction_id))
);
create policy disputes_insert on public.disputes for insert to authenticated with check (
  raised_by = auth.uid() and status = 'open'
  and (introduction_id is null or public.is_party_to_introduction(introduction_id))
);
create policy disputes_admin on public.disputes for update to authenticated using (public.is_admin());

create policy reputation_read on public.reputation_events for select using (true);
create policy risk_admin on public.risk_flags for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ledger: read-only for the parties; all writes happen in privileged functions.
create policy ledger_scout on public.ledger_entries for select to authenticated
  using (scout_id = auth.uid() and account = 'scout_payable');
create policy ledger_company on public.ledger_entries for select to authenticated
  using (public.is_org_member(org_id, array['owner','admin']::org_role[]) and account = 'company_payable');
create policy ledger_admin on public.ledger_entries for select to authenticated using (public.is_admin());

create policy audit_admin on public.audit_logs for select to authenticated using (public.is_admin());

-- =============================================================================
-- Storage: public company logos under <org_id>/<file>; only owners/admins upload.
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 524288, array['image/png','image/svg+xml','image/webp'])
on conflict (id) do nothing;

create or replace function public.can_manage_logo(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  return public.is_org_member((storage.foldername(p_name))[1]::uuid, array['owner','admin']::org_role[]);
exception when invalid_text_representation then
  return false;
end $$;

create policy logos_write on storage.objects for all to authenticated
  using (bucket_id = 'logos' and public.can_manage_logo(name))
  with check (bucket_id = 'logos' and public.can_manage_logo(name));

-- =============================================================================
-- Baseline configuration
-- =============================================================================
insert into public.fee_schedules (name, platform_fee_bps, min_platform_fee_cents, is_default)
values ('Launch default (20%)', 2000, 0, true);

insert into public.platform_settings (key, value) values
  ('consent_text_version', '"2026-12-v1"'),
  ('default_ownership_window_days', '180'),
  ('payments_mode', '"simulated"');
