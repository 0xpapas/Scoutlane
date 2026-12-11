# Database schema

Source of truth: `supabase/migrations/20261211000000_initial_schema.sql`. Postgres 15+ on Supabase. Money is `bigint` cents. All tables have row-level security (RLS) enabled.

## Entity overview

```
auth.users 1─1 profiles ─┬─ organization_members ─┬─ organizations ─┬─ bounties ─┬─ submissions ─┬─ submission_events
                         │                        │                 │            │               ├─ ledger_entries
                         └─ scout_profiles        └─ invitations    │            │               ├─ disputes
                                                                     │            └─ saved_bounties
candidates (owned by scout) ─┬─ candidate_identifiers (hashed)       │
                             ├─ candidate_consents (per org) ────────┘
                             └─ data_requests
fee_schedules · platform_settings · message_threads/messages · notifications · reputation_events · risk_flags · audit_logs
```

## Tables

| Table | Purpose | Who can read | Who can write |
| --- | --- | --- | --- |
| `profiles` | One per user; `account_type` (employer/scout), `platform_role` (user/admin) | signed-in users | self (role fields locked) |
| `organizations` | Employer companies; verification status | public | org owner/admin (verification: admin only) |
| `organization_members` | User ↔ org with role | members, self | org owner/admin; creator bootstraps as owner |
| `organization_invitations` | Pending invites (token stored hashed) | org owner/admin | org owner/admin |
| `scout_profiles` | Handle, specializations, verification, reputation counters | public | self (verification and counters locked) |
| `fee_schedules` | Platform fee in basis points + minimum; one default | signed-in | admin |
| `platform_settings` | Key/value config (consent text version, defaults, payments mode) | signed-in | admin |
| `bounties` | Role, requirements, economics snapshot, status | published: public; all: org members | org owner/admin/recruiter; publish: admin |
| `saved_bounties` | Scout watchlist | self | self |
| `candidates` | Candidate personal data, owned by one scout | owning scout; employer **only with granted consent**; admin | owning scout |
| `candidate_identifiers` | HMAC hashes of email/LinkedIn/phone/GitHub for duplicate detection | owning scout | owning scout |
| `candidate_consents` | Per-employer consent with wording version and evidence | scout, org, admin | server only (service role) |
| `data_requests` | Access/deletion/withdrawal requests | admin | admin / server |
| `submissions` | Candidate → bounty; status, attribution window, duplicate link | scout (own); employer (consented only); admin | scout inserts; state via `transition_submission()` |
| `submission_events` | Append-only status history | as submission | functions/triggers only |
| `message_threads`, `messages` | Employer ↔ scout messaging | participants | participants |
| `notifications` | In-app notifications | recipient | server |
| `disputes` | Attribution/duplicate/payment/guarantee/conduct disputes | parties, admin | parties open; admin resolves |
| `reputation_events` | Point events that make up a scout's reputation | public | functions only |
| `risk_flags` | Suspicious-activity queue | admin | admin / server |
| `ledger_entries` | Simulated double-entry ledger | scout: own scout lines; org owner/admin: employer lines; admin: all | functions only |
| `audit_logs` | Append-only audit trail | admin | functions only; no update/delete for anyone |

## Privileged functions

| Function | Caller | Effect |
| --- | --- | --- |
| `transition_submission(id, to, note, start_date)` | employer / scout / admin | Validates the transition for the caller's role, updates status, writes event + audit; on `hired` creates 3 ledger lines and reputation; on `bounty_payable`/`bounty_paid` advances ledger; on rejection after hire voids ledger |
| `review_bounty(id, approve, note)` | admin | `pending_review` → `published`/`rejected`, sets `published_at`, audit |
| `set_verification(entity, id, status, note)` | admin | Verifies/rejects/suspends organizations or scouts, audit |
| `candidate_is_owned_at_org(org, hashes[])` | signed-in | Yes/no duplicate pre-check that never reveals the owner |

## Triggers
- `prepare_new_bounty`: forces `draft`, applies the default fee schedule.
- `guard_bounty_update`: limits employer status moves; locks economics after publication.
- `prepare_new_submission`: sets org, ownership window, per-scout limit, duplicate detection.
- `guard_*`: block direct edits of status, verification, roles, counters.
- `log_submission_insert`: first history event + submission counter.

## Storage
Private bucket `resumes`; objects under `<scout_id>/…`; only the owner can read or write directly. Employers receive server-generated signed URLs after a consent check.

## Seed configuration
Default fee schedule "Launch default (25%)": 2500 bps, $1,000 minimum. Settings: `consent_text_version=2026-12-v1`, guarantee 90 days, ownership 180 days, `payments_mode=simulated`.
