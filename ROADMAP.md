# Roadmap

Each milestone is independently shippable and tested. Nothing is deployed publicly without founder approval.

## Phase 1: Foundation
- [x] **M1 Foundation** (this release): repository, architecture, schema + RLS + privileged functions, database security tests, domain rules + tests, design system (light/dark), all 12 core pages on fictional data, docs.
- [ ] **M1.1 Founder decisions**: resolve the open decisions in PRODUCT_SPEC.md; adjust defaults.

## Phase 2: Marketplace MVP
- [ ] **M2 Auth and persistence**: create Supabase dev + staging projects; magic-link auth; `proxy.ts` session refresh; onboarding (employer org creation / scout profile); `queries.ts` switched to Supabase; `seed.sql` from fixtures; route guards per role.
- [ ] **M3 Bounties end-to-end**: create/edit draft → submit for review → admin approve → marketplace; save/follow bounties; URL-synced filters; per-page metadata.
- [ ] **M4 Submissions end-to-end**: server action with zod; identifier hashing; résumé upload to private storage; consent email (Resend) + confirmation page; duplicate pre-check UI.
- [ ] **M5 Employer review**: pipeline actions via `transition_submission`; rejection reasons; candidate detail with signed résumé link; team invitations.
- [ ] **M6 Basic admin**: verification queue, bounty review, user management actions (wired).

## Phase 3: Marketplace operations
- [ ] Notifications (in-app + email) · messaging threads
- [ ] Attribution disputes workflow · direct-applicant conflict claims
- [ ] Reputation computation and public profile signals
- [ ] Earnings dashboards on live ledger · scheduled job moving guarantee-elapsed hires to `bounty_payable` for admin approval
- [ ] Audit log viewer with filters · suspicious-activity rules (duplicate bursts, consent anomalies)
- [ ] Candidate privacy portal: consent withdrawal, access, deletion

## Phase 4: Integrations and commercialization (each needs founder approval)
- [ ] Stripe Connect (Express) payouts and employer invoicing: **real money, explicit approval required**
- [ ] ATS integrations (Greenhouse, Lever, Ashby)
- [ ] Company analytics · advanced search (Postgres full-text first)
- [ ] Enterprise orgs: SSO, granular permissions, multiple teams

## Known gaps in M1
- Auth pages are visual only; dashboards show a fixed demo identity.
- Forms validate but do not persist.
- Dynamic pages use the default browser tab title.
- Mobile navigation scrolls horizontally; it needs a menu.
