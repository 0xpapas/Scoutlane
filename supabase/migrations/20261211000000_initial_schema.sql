-- =============================================================================
-- Scoutline — initial schema (Phase 1)
-- Postgres 15+ / Supabase. All money is stored as integer cents.
-- Every table has row-level security enabled. Writes that change money,
-- status or verification go through SECURITY DEFINER functions that check
-- the caller's role, so a client can never set those fields directly.
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.platform_role       as enum ('user', 'admin');
create type public.account_type        as enum ('employer', 'scout');
create type public.org_role            as enum ('owner', 'admin', 'recruiter', 'hiring_manager');
create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected', 'suspended');
create type public.sector              as enum ('ai', 'web3', 'fintech', 'security', 'devinfra', 'enterprise');
create type public.seniority           as enum ('junior', 'mid', 'senior', 'staff', 'principal', 'executive');
create type public.work_mode           as enum ('remote', 'hybrid', 'onsite');
create type public.bounty_status       as enum ('draft', 'pending_review', 'published', 'paused', 'closed', 'filled', 'rejected');
create type public.submission_status   as enum (
  'submitted', 'under_review', 'accepted_for_screening', 'interviewing', 'final_interview',
  'offer_extended', 'offer_accepted', 'hired', 'guarantee_period', 'bounty_payable',
  'bounty_paid', 'rejected', 'withdrawn'
);
create type public.consent_status      as enum ('requested', 'granted', 'revoked', 'expired');
create type public.identifier_kind     as enum ('email', 'linkedin', 'phone', 'github');
create type public.dispute_kind        as enum ('attribution', 'duplicate', 'payment', 'guarantee', 'conduct', 'other');
create type public.dispute_status      as enum ('open', 'under_review', 'resolved', 'dismissed');
create type public.ledger_account      as enum ('employer_payable', 'scout_payable', 'platform_revenue');
create type public.ledger_status       as enum ('pending', 'approved', 'paid', 'void');
create type public.risk_severity       as enum ('low', 'medium', 'high');

-- -----------------------------------------------------------------------------
-- Shared trigger: updated_at
-- -----------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- Identity
-- -----------------------------------------------------------------------------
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

create table public.organizations (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(name) between 1 and 160),
  slug                 citext not null unique check (slug ~ '^[a-z0-9-]{2,64}$'),
  website              text,
  email_domain         citext,
  sector               public.sector,
  headcount_band       text,
  headquarters         text,
  description          text check (char_length(description) <= 5000),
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
  specializations      public.sector[] not null default '{}',
  skills               text[] not null default '{}',
  linkedin_url         text,
  verification_status  public.verification_status not null default 'unverified',
  verified_at          timestamptz,
  verified_by          uuid references public.profiles (id),
  -- Denormalised counters maintained by triggers/functions, never by clients.
  reputation_score     integer not null default 0,
  submissions_count    integer not null default 0,
  placements_count     integer not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger scout_profiles_touch before update on public.scout_profiles
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Platform configuration (fees are data, not code)
-- -----------------------------------------------------------------------------
create table public.fee_schedules (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  platform_fee_bps       integer not null check (platform_fee_bps between 0 and 10000), -- 2500 = 25%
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

-- -----------------------------------------------------------------------------
-- Bounties
-- -----------------------------------------------------------------------------
create table public.bounties (
  id                         uuid primary key default gen_random_uuid(),
  org_id                     uuid not null references public.organizations (id) on delete restrict,
  created_by                 uuid not null references public.profiles (id),
  title                      text not null check (char_length(title) between 4 and 140),
  sector                     public.sector not null,
  seniority                  public.seniority not null,
  work_mode                  public.work_mode not null,
  locations                  text[] not null default '{}',
  salary_min_cents           bigint check (salary_min_cents >= 0),
  salary_max_cents           bigint check (salary_max_cents >= salary_min_cents),
  currency                   char(3) not null default 'USD',
  summary                    text not null check (char_length(summary) <= 600),
  description                text not null check (char_length(description) <= 20000),
  must_have                  text[] not null default '{}',
  nice_to_have               text[] not null default '{}',
  skills                     text[] not null default '{}',
  openings                   integer not null default 1 check (openings between 1 and 50),
  -- Economics. Snapshotted at publish time so later fee changes never alter an agreed deal.
  bounty_amount_cents        bigint  not null check (bounty_amount_cents > 0),
  fee_schedule_id            uuid references public.fee_schedules (id),
  platform_fee_bps           integer not null check (platform_fee_bps between 0 and 10000),
  platform_fee_cents         bigint  not null check (platform_fee_cents >= 0),
  scout_reward_cents         bigint  generated always as (bounty_amount_cents - platform_fee_cents) stored,
  guarantee_days             integer not null default 90  check (guarantee_days between 0 and 365),
  ownership_window_days      integer not null default 180 check (ownership_window_days between 30 and 730),
  max_active_per_scout       integer not null default 5   check (max_active_per_scout between 1 and 50),
  status                     public.bounty_status not null default 'draft',
  review_note                text,
  reviewed_by                uuid references public.profiles (id),
  published_at               timestamptz,
  closes_at                  timestamptz,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  check (platform_fee_cents <= bounty_amount_cents)
);
create index on public.bounties (status, sector);
create index on public.bounties (org_id);
create trigger bounties_touch before update on public.bounties
  for each row execute function public.touch_updated_at();

create table public.saved_bounties (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  bounty_id   uuid not null references public.bounties (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, bounty_id)
);

-- -----------------------------------------------------------------------------
-- Candidates (PII) — owned by the scout who added them
-- -----------------------------------------------------------------------------
create table public.candidates (
  id                uuid primary key default gen_random_uuid(),
  scout_id          uuid not null references public.profiles (id) on delete restrict,
  full_name         text not null check (char_length(full_name) between 1 and 160),
  email             citext not null,
  phone             text,
  linkedin_url      text,
  github_url        text,
  current_title     text,
  current_company   text,
  location          text,
  years_experience  integer check (years_experience between 0 and 60),
  resume_path       text,            -- object key in the private 'resumes' bucket
  -- Set when the candidate asks for deletion: PII columns are scrubbed, row kept
  -- only so attribution/ledger history stays consistent.
  erased_at         timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on public.candidates (scout_id);
create trigger candidates_touch before update on public.candidates
  for each row execute function public.touch_updated_at();

-- Normalised, hashed identifiers used for duplicate detection across scouts.
-- Lets the platform say "this person is already submitted" without revealing
-- one scout's candidate data to another.
create table public.candidate_identifiers (
  candidate_id  uuid not null references public.candidates (id) on delete cascade,
  kind          public.identifier_kind not null,
  value_hash    text not null,          -- hex sha256 of normalised value + server pepper
  primary key (candidate_id, kind)
);
create index on public.candidate_identifiers (value_hash);

create table public.candidate_consents (
  id                    uuid primary key default gen_random_uuid(),
  candidate_id          uuid not null references public.candidates (id) on delete cascade,
  org_id                uuid not null references public.organizations (id),
  bounty_id             uuid references public.bounties (id),
  status                public.consent_status not null default 'requested',
  token_hash            text unique,            -- for the candidate's confirmation link
  consent_text_version  text not null,          -- which wording the candidate agreed to
  requested_at          timestamptz not null default now(),
  granted_at            timestamptz,
  revoked_at            timestamptz,
  expires_at            timestamptz not null default now() + interval '14 days',
  evidence              jsonb not null default '{}'  -- ip, user agent, method
);
create index on public.candidate_consents (candidate_id);

create table public.data_requests (
  id            uuid primary key default gen_random_uuid(),
  candidate_id  uuid references public.candidates (id) on delete set null,
  kind          text not null check (kind in ('access', 'deletion', 'consent_withdrawal')),
  requester_email citext not null,
  status        text not null default 'open' check (status in ('open', 'completed', 'rejected')),
  handled_by    uuid references public.profiles (id),
  handled_at    timestamptz,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Submissions and lifecycle
-- -----------------------------------------------------------------------------
create table public.submissions (
  id                     uuid primary key default gen_random_uuid(),
  bounty_id              uuid not null references public.bounties (id) on delete restrict,
  org_id                 uuid not null references public.organizations (id),  -- denormalised for RLS
  candidate_id           uuid not null references public.candidates (id) on delete restrict,
  scout_id               uuid not null references public.profiles (id),
  consent_id             uuid references public.candidate_consents (id),
  status                 public.submission_status not null default 'submitted',
  pitch                  text not null check (char_length(pitch) between 40 and 4000),
  -- Attribution
  ownership_expires_at   timestamptz not null,
  duplicate_of           uuid references public.submissions (id),
  is_flagged_duplicate   boolean not null default false,
  -- Outcome
  rejection_reason       text,
  hired_at               timestamptz,
  start_date             date,
  guarantee_ends_at      date,
  submitted_at           timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  unique (bounty_id, candidate_id)
);
create index on public.submissions (scout_id, status);
create index on public.submissions (org_id, status);
create index on public.submissions (bounty_id, status);
create trigger submissions_touch before update on public.submissions
  for each row execute function public.touch_updated_at();

create table public.submission_events (
  id             bigint generated always as identity primary key,
  submission_id  uuid not null references public.submissions (id) on delete cascade,
  from_status    public.submission_status,
  to_status      public.submission_status not null,
  actor_id       uuid references public.profiles (id),
  note           text,
  created_at     timestamptz not null default now()
);
create index on public.submission_events (submission_id, created_at);

-- -----------------------------------------------------------------------------
-- Messaging, notifications, disputes, reputation
-- -----------------------------------------------------------------------------
create table public.message_threads (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations (id),
  scout_id       uuid not null references public.profiles (id),
  bounty_id      uuid references public.bounties (id),
  submission_id  uuid references public.submissions (id),
  created_at     timestamptz not null default now()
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

create table public.disputes (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references public.submissions (id),
  raised_by      uuid not null references public.profiles (id),
  kind           public.dispute_kind not null,
  status         public.dispute_status not null default 'open',
  description    text not null check (char_length(description) between 20 and 8000),
  resolution     text,
  resolved_by    uuid references public.profiles (id),
  resolved_at    timestamptz,
  created_at     timestamptz not null default now()
);

create table public.reputation_events (
  id             bigint generated always as identity primary key,
  scout_id       uuid not null references public.profiles (id),
  submission_id  uuid references public.submissions (id),
  kind           text not null,
  points         integer not null,
  created_at     timestamptz not null default now()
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

-- -----------------------------------------------------------------------------
-- Simulated payment ledger (no real money moves until Stripe Connect is approved)
-- Append-only. Each placement produces three balanced lines.
-- -----------------------------------------------------------------------------
create table public.ledger_entries (
  id             bigint generated always as identity primary key,
  submission_id  uuid not null references public.submissions (id),
  org_id         uuid not null references public.organizations (id),
  scout_id       uuid references public.profiles (id),
  account        public.ledger_account not null,
  amount_cents   bigint not null,          -- employer_payable is negative; the three lines sum to zero
  currency       char(3) not null default 'USD',
  status         public.ledger_status not null default 'pending',
  memo           text,
  approved_by    uuid references public.profiles (id),
  approved_at    timestamptz,
  paid_at        timestamptz,
  external_ref   text,                     -- future Stripe transfer id
  created_at     timestamptz not null default now()
);
create index on public.ledger_entries (scout_id, status);
create index on public.ledger_entries (org_id, status);

-- -----------------------------------------------------------------------------
-- Audit log (append-only; no UPDATE/DELETE policy exists for anyone)
-- -----------------------------------------------------------------------------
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
-- SECURITY DEFINER so they can read membership tables without recursive RLS.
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

-- Cross-table checks used by policies. Wrapping them in SECURITY DEFINER
-- functions prevents policies on candidates/submissions from recursing.
create or replace function public.owns_candidate(p_candidate uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from candidates where id = p_candidate and scout_id = auth.uid());
$$;

create or replace function public.consent_granted(p_consent uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from candidate_consents where id = p_consent and status = 'granted');
$$;

create or replace function public.employer_can_view_candidate(p_candidate uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from submissions s
    join candidate_consents c on c.id = s.consent_id
    where s.candidate_id = p_candidate and c.status = 'granted' and public.is_org_member(s.org_id)
  );
$$;

create or replace function public.write_audit(
  p_action text, p_entity_type text, p_entity_id text, p_org uuid, p_meta jsonb default '{}'
) returns void
language sql security definer set search_path = public as $$
  insert into audit_logs (actor_id, action, entity_type, entity_id, org_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_org, coalesce(p_meta, '{}'));
$$;

-- =============================================================================
-- Guard triggers: block clients from changing privileged columns directly.
-- Privileged functions set `app.privileged = on` for their transaction.
-- =============================================================================
create or replace function public.is_privileged_context() returns boolean
language sql stable as $$
  select coalesce(current_setting('app.privileged', true), '') = 'on'
      or coalesce(auth.role(), '') = 'service_role';
$$;

create or replace function public.guard_bounty_update() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() or public.is_admin() then
    return new;
  end if;
  -- Employers may move draft <-> pending_review, and published <-> paused / closed.
  if new.status is distinct from old.status and not (
       (old.status = 'draft'          and new.status = 'pending_review')
    or (old.status = 'pending_review' and new.status = 'draft')
    or (old.status = 'rejected'       and new.status = 'draft')
    or (old.status = 'published'      and new.status in ('paused', 'closed'))
    or (old.status = 'paused'         and new.status in ('published', 'closed'))
  ) then
    raise exception 'bounty status change % -> % requires an administrator', old.status, new.status;
  end if;
  -- Economics are frozen once a bounty has been published.
  if old.published_at is not null and (
       new.bounty_amount_cents is distinct from old.bounty_amount_cents
    or new.platform_fee_bps    is distinct from old.platform_fee_bps
    or new.platform_fee_cents  is distinct from old.platform_fee_cents
    or new.guarantee_days      is distinct from old.guarantee_days
    or new.ownership_window_days is distinct from old.ownership_window_days
  ) then
    raise exception 'bounty economics are locked after publication';
  end if;
  if new.org_id is distinct from old.org_id
     or new.published_at is distinct from old.published_at
     or new.reviewed_by is distinct from old.reviewed_by then
    raise exception 'protected bounty field';
  end if;
  return new;
end $$;
create trigger bounties_guard before update on public.bounties
  for each row execute function public.guard_bounty_update();

-- New bounties always start as drafts and take the platform's current fee.
create or replace function public.prepare_new_bounty() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  fs fee_schedules%rowtype;
begin
  if not public.is_privileged_context() then
    new.status := 'draft';
    new.published_at := null;
    new.reviewed_by := null;
  end if;
  select * into fs from fee_schedules where is_default limit 1;
  if fs.id is null then
    raise exception 'no default fee schedule configured';
  end if;
  new.fee_schedule_id := fs.id;
  new.platform_fee_bps := fs.platform_fee_bps;
  new.platform_fee_cents := greatest(fs.min_platform_fee_cents,
                                     (new.bounty_amount_cents * fs.platform_fee_bps) / 10000);
  if new.platform_fee_cents > new.bounty_amount_cents then
    raise exception 'bounty amount is below the minimum platform fee';
  end if;
  return new;
end $$;
create trigger bounties_prepare before insert on public.bounties
  for each row execute function public.prepare_new_bounty();

-- Recompute the fee when a draft's amount changes.
create or replace function public.reprice_draft_bounty() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  fs fee_schedules%rowtype;
begin
  if new.published_at is null and new.bounty_amount_cents is distinct from old.bounty_amount_cents then
    select * into fs from fee_schedules where is_default limit 1;
    new.fee_schedule_id := fs.id;
    new.platform_fee_bps := fs.platform_fee_bps;
    new.platform_fee_cents := greatest(fs.min_platform_fee_cents,
                                       (new.bounty_amount_cents * fs.platform_fee_bps) / 10000);
  end if;
  return new;
end $$;
create trigger bounties_reprice before update on public.bounties
  for each row execute function public.reprice_draft_bounty();

create or replace function public.guard_profile_update() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() or public.is_admin() then
    return new;
  end if;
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
  if public.is_privileged_context() or public.is_admin() then
    return new;
  end if;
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
  if public.is_privileged_context() or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
    new.verified_at := null; new.verified_by := null;
    new.reputation_score := 0; new.submissions_count := 0; new.placements_count := 0;
    return new;
  end if;
  if new.verification_status is distinct from old.verification_status
     or new.verified_at is distinct from old.verified_at
     or new.reputation_score is distinct from old.reputation_score
     or new.submissions_count is distinct from old.submissions_count
     or new.placements_count is distinct from old.placements_count then
    raise exception 'protected scout profile field';
  end if;
  return new;
end $$;
create trigger scout_profiles_guard before insert or update on public.scout_profiles
  for each row execute function public.guard_scout_profile();

-- =============================================================================
-- Submission lifecycle — the ONLY way to change a submission's status.
-- Mirrors src/lib/domain/submission-status.ts (keep both in sync; tests cover the TS side).
-- =============================================================================
create or replace function public.submission_transition_allowed(
  p_from public.submission_status, p_to public.submission_status, p_actor text
) returns boolean
language sql immutable as $$
  select case
    when p_actor = 'admin' then (p_from, p_to) in (
      ('guarantee_period','bounty_payable'), ('bounty_payable','bounty_paid'),
      ('guarantee_period','rejected'), ('hired','guarantee_period')
    ) or (p_to = 'rejected' and p_from not in ('bounty_payable','bounty_paid','rejected','withdrawn'))
    when p_actor = 'employer' then (p_from, p_to) in (
      ('submitted','under_review'), ('submitted','rejected'),
      ('under_review','accepted_for_screening'), ('under_review','rejected'),
      ('accepted_for_screening','interviewing'), ('accepted_for_screening','rejected'),
      ('interviewing','final_interview'), ('interviewing','offer_extended'), ('interviewing','rejected'),
      ('final_interview','offer_extended'), ('final_interview','rejected'),
      ('offer_extended','offer_accepted'), ('offer_extended','rejected'),
      ('offer_accepted','hired'), ('offer_accepted','rejected'),
      ('hired','guarantee_period')
    )
    when p_actor = 'scout' then p_to = 'withdrawn' and p_from in (
      'submitted','under_review','accepted_for_screening','interviewing','final_interview','offer_extended'
    )
    else false
  end;
$$;

create or replace function public.transition_submission(
  p_submission uuid, p_to public.submission_status, p_note text default null,
  p_start_date date default null
) returns public.submissions
language plpgsql security definer set search_path = public as $$
declare
  s  submissions%rowtype;
  b  bounties%rowtype;
  actor text;
  v_from public.submission_status;
begin
  select * into s from submissions where id = p_submission for update;
  if not found then raise exception 'submission not found'; end if;
  select * into b from bounties where id = s.bounty_id;
  v_from := s.status;

  if public.is_admin() then
    actor := 'admin';
  elsif public.is_org_member(s.org_id, array['owner','admin','recruiter','hiring_manager']::org_role[]) then
    actor := 'employer';
  elsif s.scout_id = auth.uid() then
    actor := 'scout';
  else
    raise exception 'not authorised';
  end if;

  -- Admins may also perform any employer transition (e.g. on behalf of a customer).
  if not (public.submission_transition_allowed(s.status, p_to, actor)
          or (actor = 'admin' and public.submission_transition_allowed(s.status, p_to, 'employer'))) then
    raise exception 'transition % -> % not allowed for %', s.status, p_to, actor;
  end if;
  if p_to = 'rejected' and coalesce(trim(p_note), '') = '' then
    raise exception 'a reason is required when rejecting';
  end if;

  perform set_config('app.privileged', 'on', true);

  update submissions set
    status            = p_to,
    rejection_reason  = case when p_to = 'rejected' then p_note else rejection_reason end,
    hired_at          = case when p_to = 'hired' then now() else hired_at end,
    start_date        = case when p_to = 'hired' then coalesce(p_start_date, current_date) else start_date end,
    guarantee_ends_at = case when p_to = 'hired'
                             then coalesce(p_start_date, current_date) + b.guarantee_days
                             else guarantee_ends_at end
  where id = s.id
  returning * into s;

  insert into submission_events (submission_id, from_status, to_status, actor_id, note)
  values (s.id, v_from, p_to, auth.uid(), p_note);

  -- Hire creates the simulated obligation in the ledger (pending until admin approval).
  if p_to = 'hired' then
    insert into ledger_entries (submission_id, org_id, scout_id, account, amount_cents, memo) values
      (s.id, s.org_id, null,       'employer_payable', -b.bounty_amount_cents, 'Bounty obligation'),
      (s.id, s.org_id, s.scout_id, 'scout_payable',     b.scout_reward_cents,  'Scout reward'),
      (s.id, s.org_id, null,       'platform_revenue',  b.platform_fee_cents,  'Platform fee');
    update scout_profiles set placements_count = placements_count + 1 where user_id = s.scout_id;
    insert into reputation_events (scout_id, submission_id, kind, points) values (s.scout_id, s.id, 'placement', 100);
  elsif p_to = 'bounty_payable' then
    update ledger_entries set status = 'approved', approved_by = auth.uid(), approved_at = now()
      where submission_id = s.id and status = 'pending';
  elsif p_to = 'bounty_paid' then
    update ledger_entries set status = 'paid', paid_at = now()
      where submission_id = s.id and status = 'approved';
  elsif p_to = 'rejected' and s.hired_at is not null then
    -- Candidate left during guarantee: void the unpaid obligation.
    update ledger_entries set status = 'void' where submission_id = s.id and status in ('pending','approved');
  elsif p_to = 'accepted_for_screening' then
    insert into reputation_events (scout_id, submission_id, kind, points) values (s.scout_id, s.id, 'accepted', 5);
  end if;

  perform write_audit('submission.' || p_to, 'submission', s.id::text, s.org_id,
                      jsonb_build_object('note', p_note));
  return s;
end $$;

-- Server-controlled fields on a new submission: attribution window, duplicate
-- detection and per-scout limits. Clients cannot set these themselves.
create or replace function public.prepare_new_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  b bounties%rowtype;
  v_dup uuid;
  v_active integer;
begin
  select * into b from bounties where id = new.bounty_id;
  if b.status <> 'published' then
    raise exception 'bounty is not accepting submissions';
  end if;
  new.org_id := b.org_id;
  new.status := 'submitted';
  new.submitted_at := now();
  new.ownership_expires_at := now() + make_interval(days => b.ownership_window_days);
  new.hired_at := null; new.start_date := null; new.guarantee_ends_at := null;

  select count(*) into v_active from submissions
   where bounty_id = new.bounty_id and scout_id = new.scout_id
     and status not in ('rejected','withdrawn');
  if v_active >= b.max_active_per_scout then
    raise exception 'submission limit reached for this bounty';
  end if;

  -- Earliest still-owned submission of the same person (by any identifier) at this employer.
  select s.id into v_dup
    from submissions s
    join candidate_identifiers other on other.candidate_id = s.candidate_id
    join candidate_identifiers mine  on mine.value_hash = other.value_hash
   where mine.candidate_id = new.candidate_id
     and s.org_id = b.org_id
     and s.candidate_id <> new.candidate_id
     and s.status <> 'withdrawn'
     and s.ownership_expires_at > now()
   order by s.submitted_at asc
   limit 1;
  new.duplicate_of := v_dup;
  new.is_flagged_duplicate := v_dup is not null;
  return new;
end $$;
create trigger submissions_prepare before insert on public.submissions
  for each row execute function public.prepare_new_submission();

create or replace function public.log_submission_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into submission_events (submission_id, from_status, to_status, actor_id, note)
  values (new.id, null, new.status, auth.uid(), 'Submitted');
  perform set_config('app.privileged', 'on', true);
  update scout_profiles set submissions_count = submissions_count + 1 where user_id = new.scout_id;
  return new;
end $$;
create trigger submissions_log_insert after insert on public.submissions
  for each row execute function public.log_submission_insert();

-- Clients may not edit submission status/attribution fields directly.
create or replace function public.guard_submission_update() returns trigger
language plpgsql as $$
begin
  if public.is_privileged_context() then
    return new;
  end if;
  if (new.status, new.ownership_expires_at, new.duplicate_of, new.is_flagged_duplicate,
      new.hired_at, new.guarantee_ends_at, new.scout_id, new.candidate_id, new.bounty_id, new.org_id)
     is distinct from
     (old.status, old.ownership_expires_at, old.duplicate_of, old.is_flagged_duplicate,
      old.hired_at, old.guarantee_ends_at, old.scout_id, old.candidate_id, old.bounty_id, old.org_id) then
    raise exception 'use transition_submission() to change submission state';
  end if;
  return new;
end $$;
create trigger submissions_guard before update on public.submissions
  for each row execute function public.guard_submission_update();

-- Duplicate check that reveals only a yes/no, never who owns the candidate.
create or replace function public.candidate_is_owned_at_org(p_org uuid, p_hashes text[])
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from submissions s
    join candidate_identifiers ci on ci.candidate_id = s.candidate_id
    where s.org_id = p_org
      and ci.value_hash = any (p_hashes)
      and s.ownership_expires_at > now()
      and s.status <> 'withdrawn'
      and s.scout_id <> auth.uid()
  );
$$;

-- =============================================================================
-- Admin review functions (each writes an audit record)
-- =============================================================================
create or replace function public.review_bounty(p_bounty uuid, p_approve boolean, p_note text default null)
returns public.bounties
language plpgsql security definer set search_path = public as $$
declare b bounties%rowtype;
begin
  if not public.is_admin() then raise exception 'not authorised'; end if;
  perform set_config('app.privileged', 'on', true);
  update bounties set
    status       = case when p_approve then 'published'::bounty_status else 'rejected'::bounty_status end,
    published_at = case when p_approve then coalesce(published_at, now()) else published_at end,
    reviewed_by  = auth.uid(),
    review_note  = p_note
  where id = p_bounty and status = 'pending_review'
  returning * into b;
  if not found then raise exception 'bounty is not awaiting review'; end if;
  perform write_audit(case when p_approve then 'bounty.approved' else 'bounty.rejected' end,
                      'bounty', b.id::text, b.org_id, jsonb_build_object('note', p_note));
  return b;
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

-- Lock down: only signed-in users can call privileged functions; anon cannot.
revoke execute on function public.transition_submission(uuid, public.submission_status, text, date) from public, anon;
revoke execute on function public.review_bounty(uuid, boolean, text) from public, anon;
revoke execute on function public.set_verification(text, uuid, public.verification_status, text) from public, anon;
revoke execute on function public.write_audit(text, text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.transition_submission(uuid, public.submission_status, text, date) to authenticated;
grant execute on function public.review_bounty(uuid, boolean, text) to authenticated;
grant execute on function public.set_verification(text, uuid, public.verification_status, text) to authenticated;

-- =============================================================================
-- Row-level security
-- =============================================================================
alter table public.profiles                 enable row level security;
alter table public.organizations            enable row level security;
alter table public.organization_members     enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.scout_profiles           enable row level security;
alter table public.fee_schedules            enable row level security;
alter table public.platform_settings        enable row level security;
alter table public.bounties                 enable row level security;
alter table public.saved_bounties           enable row level security;
alter table public.candidates               enable row level security;
alter table public.candidate_identifiers    enable row level security;
alter table public.candidate_consents       enable row level security;
alter table public.data_requests            enable row level security;
alter table public.submissions              enable row level security;
alter table public.submission_events        enable row level security;
alter table public.message_threads          enable row level security;
alter table public.messages                 enable row level security;
alter table public.notifications            enable row level security;
alter table public.disputes                 enable row level security;
alter table public.reputation_events        enable row level security;
alter table public.risk_flags               enable row level security;
alter table public.ledger_entries           enable row level security;
alter table public.audit_logs               enable row level security;

-- profiles: everyone signed in can see names; you edit only yourself.
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid() and platform_role = 'user');
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin());

-- organizations: public directory; members with owner/admin edit.
create policy orgs_read   on public.organizations for select using (true);
create policy orgs_insert on public.organizations for insert to authenticated with check (created_by = auth.uid());
create policy orgs_update on public.organizations for update to authenticated
  using (public.is_org_member(id, array['owner','admin']::org_role[]) or public.is_admin());

create policy members_read on public.organization_members for select to authenticated
  using (user_id = auth.uid() or public.is_org_member(org_id) or public.is_admin());
create policy members_write on public.organization_members for all to authenticated
  using (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin())
  with check (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin());
-- First member of a brand-new organisation (its creator) may add themself as owner.
create policy members_bootstrap on public.organization_members for insert to authenticated
  with check (
    user_id = auth.uid() and role = 'owner'
    and exists (select 1 from organizations o where o.id = org_id and o.created_by = auth.uid())
    and not exists (select 1 from organization_members m where m.org_id = organization_members.org_id)
  );

create policy invites_rw on public.organization_invitations for all to authenticated
  using (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin())
  with check (public.is_org_member(org_id, array['owner','admin']::org_role[]) or public.is_admin());

-- scout profiles: public; edit own.
create policy scouts_read   on public.scout_profiles for select using (true);
create policy scouts_insert on public.scout_profiles for insert to authenticated with check (user_id = auth.uid());
create policy scouts_update on public.scout_profiles for update to authenticated using (user_id = auth.uid() or public.is_admin());

-- configuration: readable by signed-in users, writable by admins.
create policy fees_read  on public.fee_schedules for select to authenticated using (true);
create policy fees_write on public.fee_schedules for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy settings_read  on public.platform_settings for select to authenticated using (true);
create policy settings_write on public.platform_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- bounties: anyone sees published ones; org members see all of theirs.
create policy bounties_read on public.bounties for select
  using (status in ('published','filled','closed') or public.is_org_member(org_id) or public.is_admin());
create policy bounties_insert on public.bounties for insert to authenticated
  with check (created_by = auth.uid() and public.is_org_member(org_id, array['owner','admin','recruiter']::org_role[]));
create policy bounties_update on public.bounties for update to authenticated
  using (public.is_org_member(org_id, array['owner','admin','recruiter']::org_role[]) or public.is_admin());

create policy saved_rw on public.saved_bounties for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- candidates: the owning scout; admins; and an employer ONLY when the candidate
-- has granted consent for that organisation and has a submission there.
create policy candidates_scout on public.candidates for all to authenticated
  using (scout_id = auth.uid()) with check (scout_id = auth.uid());
create policy candidates_admin on public.candidates for select to authenticated using (public.is_admin());
create policy candidates_employer on public.candidates for select to authenticated
  using (public.employer_can_view_candidate(id));

-- identifier hashes: only the owning scout (dedupe runs via candidate_is_owned_at_org()).
create policy identifiers_scout on public.candidate_identifiers for all to authenticated
  using (public.owns_candidate(candidate_id)) with check (public.owns_candidate(candidate_id));

create policy consents_read on public.candidate_consents for select to authenticated using (
  public.owns_candidate(candidate_id) or public.is_org_member(org_id) or public.is_admin()
);
-- Consent rows are created/updated only by the server (service role) via the
-- candidate's confirmation link, so there is no client write policy.

create policy data_requests_admin on public.data_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- submissions
create policy submissions_scout_read on public.submissions for select to authenticated
  using (scout_id = auth.uid());
create policy submissions_employer_read on public.submissions for select to authenticated using (
  public.is_org_member(org_id) and public.consent_granted(consent_id)
);
create policy submissions_admin_read on public.submissions for select to authenticated using (public.is_admin());
create policy submissions_insert on public.submissions for insert to authenticated with check (
  scout_id = auth.uid()
  and status = 'submitted'
  and public.owns_candidate(candidate_id)
  and exists (select 1 from bounties b where b.id = bounty_id and b.status = 'published' and b.org_id = submissions.org_id)
  and exists (select 1 from scout_profiles sp where sp.user_id = auth.uid() and sp.verification_status = 'verified')
);
-- Scouts may edit their own pitch; every state change goes through transition_submission().
create policy submissions_update on public.submissions for update to authenticated
  using (scout_id = auth.uid());

create policy events_read on public.submission_events for select to authenticated using (
  exists (select 1 from submissions s where s.id = submission_id)   -- inherits submissions RLS
);

-- messaging
create policy threads_rw on public.message_threads for all to authenticated
  using (scout_id = auth.uid() or public.is_org_member(org_id) or public.is_admin())
  with check (scout_id = auth.uid() or public.is_org_member(org_id));
create policy messages_read on public.messages for select to authenticated using (
  exists (select 1 from message_threads t where t.id = thread_id)   -- inherits thread RLS
);
create policy messages_insert on public.messages for insert to authenticated with check (
  sender_id = auth.uid() and exists (select 1 from message_threads t where t.id = thread_id)
);

create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_mark on public.notifications for update to authenticated using (user_id = auth.uid());

-- disputes: parties to the submission can open and read; admins resolve.
create policy disputes_read on public.disputes for select to authenticated using (
  raised_by = auth.uid() or public.is_admin()
  or exists (select 1 from submissions s where s.id = submission_id)
);
create policy disputes_insert on public.disputes for insert to authenticated with check (
  raised_by = auth.uid() and status = 'open'
  and exists (select 1 from submissions s where s.id = submission_id)
);
create policy disputes_admin on public.disputes for update to authenticated using (public.is_admin());

create policy reputation_read on public.reputation_events for select using (true);
create policy risk_admin on public.risk_flags for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ledger: read-only for parties; all writes happen inside transition_submission().
create policy ledger_scout on public.ledger_entries for select to authenticated using (scout_id = auth.uid());
create policy ledger_org on public.ledger_entries for select to authenticated
  using (public.is_org_member(org_id, array['owner','admin']::org_role[]) and account = 'employer_payable');
create policy ledger_admin on public.ledger_entries for select to authenticated using (public.is_admin());

create policy audit_admin on public.audit_logs for select to authenticated using (public.is_admin());

-- =============================================================================
-- Storage: private résumé bucket. Objects are stored under <scout_id>/<file>.
-- Employers get short-lived signed URLs generated server-side after a consent check.
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 10485760,
        array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy resumes_owner_rw on storage.objects for all to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- =============================================================================
-- Baseline configuration
-- =============================================================================
insert into public.fee_schedules (name, platform_fee_bps, min_platform_fee_cents, is_default)
values ('Launch default (25%)', 2500, 100000, true);

insert into public.platform_settings (key, value) values
  ('consent_text_version', '"2026-12-v1"'),
  ('default_guarantee_days', '90'),
  ('default_ownership_window_days', '180'),
  ('payments_mode', '"simulated"');
