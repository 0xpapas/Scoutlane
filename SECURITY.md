# Security

## Reporting
Please report vulnerabilities privately to the maintainers (security contact to be added before launch). Do not open public issues for security problems.

## Principles
1. **Defense in depth.** The database (RLS + guarded functions) is the primary authorization layer; server code checks again; the UI only hides what users can't do.
2. **Least privilege.** The browser uses only the public key. The service key is used only in narrowly scoped server code (recording a prospect's consent, scheduled jobs).
3. **No direct writes to sensitive state.** Introduction status, deal stage, verification, roles, reputation counters, campaign economics after publication, and ledger lines are protected by guard triggers and changed only by audited functions.
4. **Prospect data is minimized and consented.** Before the prospect confirms, a company sees only title, company, size, industry and the relationship. Name, email and phone are released only after consent, and never shown publicly. Identifiers used for duplicate detection are HMAC-hashed with a server-side secret (`IDENTIFIER_PEPPER`).
5. **Private exclusion lists.** A company's customer and pipeline exclusions are visible only to that company and operations; Scouts see only that an introduction was rejected.
6. **Append-only audit log** for verification, campaign review, status changes, consent and payments.
7. **No real payments** until explicitly approved (`PAYMENTS_MODE=simulated` is the only accepted value).

## Demo backend limitations (until Milestone 2)
The current build has no sign-in. `src/server/demo-store.ts` keeps fictional data in server memory, and each workspace (`/scout`, `/company`, `/admin`) acts as one fixed demo identity. Anyone who can reach the app can therefore act as any of the three. This is acceptable only for local development:
- Server Actions refuse to run when `VERCEL` is set, so a hosted deployment is read-only.
- Server Actions still validate every input with zod and check that the introduction belongs to the demo Scout or company.
- Do **not** deploy this build anywhere public. Milestone 2 replaces the demo identity with Supabase Auth and the database policies tested below.

## Secrets (the repository is public)
- Never commit `.env*` files (git ignores them, except `.env.example`, which contains no values).
- `NEXT_PUBLIC_*` variables are visible to everyone; only the Supabase URL and publishable key may use that prefix.
- Rotate any key that is ever pasted into an issue, PR, log or chat.
- Enable GitHub secret scanning and push protection on the repository.

## Verified by tests (`supabase/tests/rls.test.ts`)
- Campaigns are created as drafts and priced by the server; companies cannot publish their own campaigns; economics lock at publication and budgets can only grow.
- Unverified Scouts cannot propose; the ownership window, snapshot and duplicate/exclusion flags are set by the server; the exclusion flag is hidden from Scouts.
- Scouts cannot read each other's prospects or introductions; other companies see nothing.
- Companies cannot see a prospect's identity before consent; only the service role can record consent; an unrecognised relationship withdraws the introduction and raises a flag.
- Status and deal stage change only through functions, with per-role rules, required reasons, and budget/cap enforcement at approval.
- The ledger balances to zero; Scouts see only their lines, company owners/admins only theirs.
- Users cannot edit reputation, verification or roles; the audit log is admin-only; anonymous users cannot call privileged functions.

## Pre-launch checklist
- [ ] Supabase: leaked-password protection, auth rate limits, restricted redirect URLs
- [ ] Security headers (CSP, HSTS, frame-ancestors) in `next.config.ts`
- [ ] Rate limiting on introduction and consent endpoints; consent links signed, single-use and expiring
- [ ] Backups and point-in-time recovery on the production database
- [ ] Privacy policy, prospect notice and referral-fee disclosure reviewed by counsel
- [ ] Dependency scanning (Dependabot) and secret scanning enabled on GitHub
