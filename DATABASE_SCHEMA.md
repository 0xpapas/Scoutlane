# Database schema

Source of truth: `supabase/migrations/20261211000000_initial_schema.sql`. Postgres 15+ on Supabase. Money is `bigint` cents. All 26 tables have row-level security (RLS) enabled, and every policy is exercised by `supabase/tests/rls.test.ts`.

This migration replaced the recruiting schema before it was ever applied to a shared database (see MIGRATION_PLAN.md). From now on migrations are append-only.

## Entity overview

```
auth.users 1─1 profiles ─┬─ organization_members ─┬─ organizations ─┬─ campaigns ─┬─ introductions ─┬─ introduction_events
                         │                        │                 │             │                 ├─ ledger_entries
                         └─ scout_profiles        ├─ invitations    │             │                 ├─ disputes
                            └─ scout_experience   └─ account_exclusions (private)  │                 └─ reputation_events
                                                                    │             ├─ campaign_target_accounts
                                                                    │             └─ saved_campaigns
prospects (owned by Scout) ─┬─ prospect_identifiers (hashed)        │
                            ├─ prospect_consents (per introduction) ┘
                            └─ data_requests
fee_schedules · platform_settings · message_threads/messages · notifications · risk_flags · audit_logs
```

## Tables

| Table | Purpose | Who can read | Who can write |
| --- | --- | --- | --- |
| `profiles` | One per user; `account_type` (company/scout), `platform_role` (user/admin) | signed-in users | self (role fields locked) |
| `organizations` | Companies; product overview, size, logo, verification | public | org owner/admin (verification: admin only) |
| `organization_members` | User ↔ org with role owner/admin/seller/viewer | members, self | org owner/admin; creator bootstraps as owner |
| `organization_invitations` | Pending invites (token stored hashed) | org owner/admin | org owner/admin |
| `scout_profiles` | Handle, network industries/personas/regions, expertise, verification, reputation and counters | public | self (verification and counters locked) |
| `scout_experience` | Employment history | public | self |
| `fee_schedules` | Platform fee in basis points + minimum; one default | signed-in | admin |
| `platform_settings` | Key/value config | signed-in | admin |
| `campaigns` | Targeting, criteria, economics snapshot (fee bps, generated Scout rewards), cap, budget, per-Scout limit, status | active/paused/closed: public; all: org members | org owner/admin; publish: admin via `review_campaign` |
| `campaign_target_accounts` | Named accounts for account-list campaigns | as campaign | org owner/admin |
| `account_exclusions` | Customers, open opportunities, do-not-contact domains | **org members and admin only** | org owner/admin |
| `saved_campaigns` | Scout watchlist | self | self |
| `prospects` | Prospect personal data, owned by one Scout | owning Scout; company **only after granted consent**; admin | owning Scout |
| `prospect_identifiers` | HMAC hashes of email/LinkedIn/phone for duplicate detection | owning Scout | owning Scout |
| `prospect_consents` | Consent request/response per introduction, relationship confirmation, wording version, evidence | parties, admin | functions only (`record_prospect_consent`, service role) |
| `data_requests` | Access/deletion/withdrawal requests | admin | admin / server |
| `introductions` | Prospect → campaign; pre-consent snapshot (title, company, domain, size, industry), relationship, conflict, status, deal stage, meeting times, attribution window, duplicate link, exclusion match | Scout (own; exclusion flag hidden); company (snapshot always, identity after consent); admin | Scout inserts; state via functions |
| `introduction_events` | Append-only history for both tracks, with actor kind | as introduction | functions/triggers only |
| `message_threads`, `messages` | Company ↔ Scout messaging (later) | participants | participants |
| `notifications` | In-app notifications | recipient | server |
| `disputes` | Attribution, duplicate, qualification, no-show, payment, conduct, fraud | parties, admin | parties open; admin resolves |
| `reputation_events` | Points that make up a Scout's reputation | public | functions only |
| `risk_flags` | Suspicious-activity queue | admin | admin / server |
| `ledger_entries` | Simulated double-entry ledger (`kind` meeting/deal_bonus) | Scout: own scout lines; org owner/admin: company lines; admin: all | functions only |
| `audit_logs` | Append-only audit trail | admin | functions only; no update/delete for anyone |

## Privileged functions

| Function | Caller | Effect |
| --- | --- | --- |
| `transition_introduction(id, to, note, meeting_at)` | company / Scout / admin | Checks the move for the caller's role, a reason where required, budget/cap at approval, a meeting time where required. Approval creates the consent request; `qualification_verified` writes three ledger lines and reputation; `reward_approved`/`reward_paid` advance them; rejection or duplicate voids them. Writes event + audit. |
| `set_deal_stage(id, to)` | company / admin | Deal track; `closed_won` writes pending deal-bonus lines |
| `settle_deal_bonus(id, approved\|paid\|void)` | admin | Settles bonus lines |
| `record_prospect_consent(id, accept, relationship_confirmed, evidence)` | service role only | Prospect's answer: confirmed → `consent_confirmed`; declined or relationship not recognised → `withdrawn` (+ high-severity risk flag) |
| `review_campaign(id, approve, note)` | admin | `pending_review` → `active`/`rejected` (note required to reject) |
| `set_verification(entity, id, status, note)` | admin | Verify/reject/suspend organizations or Scouts |
| `prospect_is_claimed_at_org(org, hashes[])` | signed-in | Yes/no duplicate pre-check that never reveals the owner |

Rule helpers mirrored in TypeScript: `company_transition_allowed`, `introduction_transition_allowed`, `deal_transition_allowed`, `normalize_domain`, `split_fee`.

## Triggers
- `prepare_new_campaign`: forces `draft`, prices from the default fee schedule.
- `guard_campaign_update`: limits company status moves; after publication locks economics and only lets budget and cap grow.
- `prepare_new_introduction`: campaign active, unexpired, has capacity; Scout verified and not a member of the company; per-Scout limit; ownership window; duplicate detection by hash; exclusion match; snapshot.
- `log_introduction_insert`: first history event; risk flag for duplicates.
- `guard_*`: block direct edits of status, verification, roles, counters.

## Storage
Public bucket `logos` for company logos; writes limited to org owners/admins (`can_manage_logo()`). No private files are stored.

## Seed configuration
Fee schedule "Launch default (20%)": 2000 bps, no minimum. Settings: `consent_text_version=2026-12-v1`, `default_ownership_window_days=180`, `payments_mode=simulated`.
