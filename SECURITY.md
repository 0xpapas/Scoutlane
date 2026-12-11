# Security

## Reporting
Please report vulnerabilities privately to the maintainers (security contact to be added before launch). Do not open public issues for security problems.

## Principles
1. **Defense in depth.** The database (RLS + guarded functions) is the primary authorization layer; server code checks again; the UI only hides what users can't do.
2. **Least privilege.** The browser uses only the public key. The service key is used only in narrowly scoped server code (consent confirmation, scheduled jobs), never in a request path that takes user-controlled IDs without checks.
3. **No direct writes to sensitive state.** Submission status, verification, roles, reputation counters, fees on published bounties, and ledger lines are protected by guard triggers and changed only by audited functions.
4. **Candidate data is minimized and consented.** Employers see candidate data only after the candidate confirms consent for that employer. Identifiers used for duplicate detection are HMAC-hashed with a server-side secret (`IDENTIFIER_PEPPER`).
5. **Append-only audit log** for verification, bounty review, status changes and payments. No role can update or delete audit rows.
6. **No real payments** until explicitly approved (`PAYMENTS_MODE=simulated` is the only accepted value).

## Secrets (the repository is public)
- Never commit `.env*` files (git ignores them, except `.env.example`, which contains no values).
- `NEXT_PUBLIC_*` variables are visible to everyone; only the Supabase URL and publishable key may use that prefix.
- Rotate any key that is ever pasted into an issue, PR, log or chat.
- Enable GitHub secret scanning and push protection on the repository.

## Verified by tests (`supabase/tests/rls.test.ts`)
- New bounties are forced to draft; employers cannot publish or change economics after publication.
- Drafts are invisible to other organizations and to scouts.
- Unverified scouts cannot submit; the ownership window is set by the server.
- Employers cannot see a submission or candidate before consent.
- Scouts cannot read each other's candidates or submissions; duplicates are detected across scouts.
- Status changes only via `transition_submission`, with per-role rules; only admins release payments.
- Ledger lines balance to zero; scouts see only their own lines.
- Users cannot self-promote to admin or edit reputation or verification.
- Audit log is admin-only; anonymous users cannot call privileged functions.

## Pre-launch checklist
- [ ] Supabase: enable leaked-password protection, set auth rate limits, restrict redirect URLs
- [ ] Security headers (CSP, HSTS, frame-ancestors) in `next.config.ts`
- [ ] Rate limiting on submission and consent endpoints
- [ ] Résumé upload: MIME sniffing + malware scanning
- [ ] Backups and point-in-time recovery on the production database
- [ ] Data-processing agreement and privacy policy reviewed by counsel
- [ ] Dependency scanning (Dependabot) and secret scanning enabled on GitHub
