# Product specification

## Vision
A marketplace where companies pay fixed bounties for hires instead of agency fees, and people with strong technical networks (engineers, operators, independent recruiters) earn rewards for introducing candidates who get hired and stay. The economic model borrows from security bug-bounty platforms, but the workflows are built for recruiting.

Launch sectors: AI/ML, blockchain and Web3, fintech, cybersecurity, developer infrastructure, enterprise software.

## Economics
- The employer sets a **total bounty** per role (e.g. $20,000).
- The platform keeps a **configurable fee** (default 25%, minimum $1,000). The scout receives the rest ($15,000).
- Fee settings live in the `fee_schedules` table, not in code. A bounty **snapshots** its fee when created; once published, its economics are locked, so later fee changes never alter an agreed deal.
- The obligation is created at **hire**, becomes **payable** after the **guarantee period** (default 90 days), and is **paid** after admin approval.
- Phase 1–3: payments are a **simulated ledger** with manual admin approval. Real money (Stripe Connect) needs explicit founder approval.

## Users and permissions

| Capability | Employer | Scout | Admin |
| --- | --- | --- | --- |
| Create/edit draft bounties | owner, admin, recruiter | — | ✓ |
| Publish a bounty | — (submits for review) | — | ✓ |
| Browse published bounties | ✓ | ✓ | ✓ |
| Submit candidates | — | verified scouts only | — |
| See candidate details | only after candidate consent | own candidates | ✓ |
| Move a submission through the pipeline | ✓ (up to guarantee period) | withdraw only | ✓ |
| Release payment (payable → paid) | — | — | ✓ |
| Verify accounts, set fees, read audit log | — | — | ✓ |

Organization roles: `owner`, `admin`, `recruiter`, `hiring_manager`.

## Candidate lifecycle

```
submitted → under_review → accepted_for_screening → interviewing → final_interview
  → offer_extended → offer_accepted → hired → guarantee_period → bounty_payable → bounty_paid
Any live stage → rejected (reason required) · Before offer acceptance → withdrawn (by scout)
```
- Every change is recorded with a timestamp, actor and note (`submission_events`).
- `interviewing → offer_extended` may skip the final interview.
- A candidate who leaves during the guarantee period becomes `rejected` and the unpaid obligation is voided.

## Attribution rules (proposed defaults — need founder confirmation)
1. **Ownership window:** the first scout to submit a person to an **employer** (not just a role) owns that introduction for **180 days**.
2. **Matching:** a person is identified by any of normalized email, LinkedIn slug, phone or GitHub. Values are hashed with a server-side key, so scouts never see each other's candidates.
3. **Duplicates:** a later submission of the same person to the same employer is flagged automatically and linked to the earlier one. The first scout keeps attribution **even if the first submission was rejected**, until the window ends.
4. **Withdrawn** submissions release ownership immediately.
5. **Direct-applicant conflicts:** if an employer already had the person in its pipeline, it may open an attribution dispute with evidence. Admin decides.
6. Disputes (attribution, duplicate, payment, guarantee, conduct) are opened by either party and resolved by admins. Every decision is audit-logged.

## Consent and privacy
- A scout must attest that the candidate agreed. The candidate then receives an email with a **confirmation link**. The employer sees **nothing** about the candidate until they confirm (enforced in the database).
- Consent is specific to one employer, versioned (the exact wording agreed to is recorded), and expires after 14 days if not confirmed.
- Candidates can withdraw consent or request access or deletion through a public form. On deletion, personal fields are erased and the anonymized row is kept only so payment and attribution history stays consistent.
- Résumés are stored in a private bucket; employers get time-limited signed links.

## Reputation (Phase 3)
Event-based points: accepted for screening (+5), placement (+100), guarantee completed (+50), rejected as unqualified (−2), duplicate or dispute lost (−10). The public profile shows placements, submissions and acceptance rate. Candidate identities are never shown.

## Open decisions for the founder
These materially affect the business model, legal exposure or architecture. Defaults are already built in and can be changed.

| # | Decision | Default built | Why it matters |
| --- | --- | --- | --- |
| 1 | **Product name** | "Scoutline" (placeholder) | Domain, trademark search, branding |
| 2 | **Fee model:** fee inside the bounty (scout gets 75%) vs. on top (employer pays bounty + fee) | Inside, 25%, $1k minimum | Pricing and how bounties read to scouts |
| 3 | **When employers pay:** on hire into escrow, or after the guarantee period | Obligation at hire, payable after guarantee | Collection risk vs. employer friction |
| 4 | **Guarantee failure:** refund, replacement, or pro-rata | Void the obligation (full refund) | Revenue risk |
| 5 | **Ownership window length and scope** (per employer, 180 days; survives rejection) | As stated | Fairness to scouts, gaming risk |
| 6 | **Consent:** candidate email confirmation (strict) vs. scout attestation only | Strict email confirmation | GDPR/CCPA exposure vs. submission friction |
| 7 | **Who can be a scout:** verified-only vs. open with limits | Verified only | Quality vs. supply growth |
| 8 | **Launch geography** (US-only vs. US + EU/UK) | US-first; schema is currency-ready | EU = GDPR obligations; payout and tax rules (1099s) |
| 9 | **Scout tax and payout onboarding** (Stripe Connect Express collects W-9/W-8) | Deferred to Phase 4 | Legal requirement before real payouts |
| 10 | **Repository license** (public repository) | None (all rights reserved) | Public code without a license can be read but not legally reused |

## Legal and compliance flags (need counsel before launch)
- Paying third parties for referrals may need **recruitment-agency licensing** in some jurisdictions (e.g. parts of the EU and UK, and some US states for certain models).
- Scouts are independent contractors: **contractor classification** and tax reporting.
- **GDPR/CCPA:** lawful basis, data-processing agreements with employers, and a retention policy for candidate data.
- Employer terms must make the bounty a binding obligation on hire, with a **non-circumvention** clause.
