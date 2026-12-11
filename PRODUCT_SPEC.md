# Product specification

## One line
A marketplace where B2B companies pay a fixed, transparent reward for **qualified meetings** with decision-makers, introduced by independent professionals who genuinely know them.

## Who it's for
- **Companies** (seller side): B2B vendors with an ideal customer profile or a named account list, typically selling five- to seven-figure contracts where one meeting with the right person is worth hundreds or thousands of dollars.
- **Scouts** (introducer side): former executives, consultants, founders, advisors, fractional leaders, salespeople and industry specialists with strong relationships in a sector.
- **Prospects**: the decision-makers being introduced. They are not users of the product, but they must opt in, and the product protects their data.
- **Operations** (Scoutlane staff): verify accounts, moderate campaigns, verify meetings, settle payments, resolve disputes.

## First milestone that matters
One company pays for one successful introduction through Scoutlane. Everything in the MVP serves that path; everything else waits.

## Core objects
- **Campaign**: what the company sells; target industries, company sizes, markets, seniority and titles; optional named target accounts; qualification and disqualification criteria; meeting reward, optional closed-deal bonus, maximum introductions, total budget, per-Scout limit, closing date. Lifecycle: draft → pending review → active ⇄ paused → closed (or rejected by review). Rewards are locked once published; budget and cap can only grow.
- **Introduction**: one prospect proposed by one Scout for one campaign, with the relationship (type, years, description), why now, conflict-of-interest disclosure and three attestations.
- **Ledger**: every payable event writes three lines that sum to zero (company −, Scout +, platform +).

## Introduction lifecycle
Main path: proposed → under review → approved → prospect confirmed → introduction made → meeting scheduled → meeting completed → qualification verified → reward approved → reward paid.

Side states: rejected, duplicate, withdrawn, meeting canceled, no-show, disputed. Deal stage is a **separate track** that starts once the meeting is completed: none → opportunity created → closed won / closed lost. Meeting rewards never wait for a deal; closed-won triggers the optional bonus.

| Who | Can do |
| --- | --- |
| Company | start review, approve, reject or mark duplicate (with reason); record meetings as held, canceled or no-show; reject after a meeting (with reason); dispute a verified reward; set deal stage |
| Scout | withdraw (before the meeting is held); mark the introduction made; schedule and reschedule; dispute a rejection, duplicate or no-show |
| Prospect | confirm or decline through an emailed link (simulated by `/consent/[id]`) |
| Operations | everything a company can do, plus verify qualification, approve and pay rewards, resolve disputes, settle deal bonuses |

The rules live in `src/lib/domain/introduction-status.ts` and in SQL; a test checks they agree for every combination.

## Business model
The company sets the reward; the platform fee is **included**, not added on top, and shown on every campaign and on the prospect's disclosure.

| | Default |
| --- | --- |
| Company pays per verified meeting | $750 (example) |
| Scout earns | $600 |
| Platform fee | $150 (20%, configurable in `fee_schedules`; snapshotted on each campaign at publication) |

Nothing is owed for an introduction that doesn't produce a verified meeting. Budgets are enforced when an introduction is approved, so spend can't exceed what the company set.

## Integrity rules (all enforced in code and the database)
- **Double opt-in.** The company approves first, seeing only the prospect's title, company, size and the relationship. The prospect then confirms. Only then are name and contact details shared.
- **Relationship verification.** The prospect confirms how they know the Scout. If they don't, the introduction is withdrawn and a high-severity risk flag is raised.
- **No pay for contact details.** Money is created only when operations verify a completed meeting.
- **Duplicate detection** via hashed email, LinkedIn and phone. The first Scout owns an introduction at that company for 180 days; duplicates are flagged without revealing who owns it.
- **Exclusions.** Companies keep a private list of customers, open opportunities and do-not-contact domains; matches (including subdomains) are flagged.
- **Disclosure.** Prospects are told the Scout may be rewarded and how much. Scouts disclose conflicts and attest that rewards are allowed by their employer.
- **Limits.** Per-campaign introduction cap and budget; per-Scout active-introduction limit.
- **Disputes and reports** from either side go to an operations queue; every privileged action is in an append-only audit log.

## Out of scope for now
CRM integrations, AI matching, live payments, messaging, complex automation, and anything recruiting-related.

## Decisions made (by the founder or as defaults, can be changed)
1. Product pivot to warm B2B introductions; recruiting removed (preserved at tag `recruiting-m1`).
2. Default fee 20%, included in the company's reward, no minimum.
3. Opt-in order: company first, then prospect (protects prospects from being contacted for companies that would say no).
4. Meeting verification is done by operations after the company confirms.
5. Payments are a simulated ledger with manual approval until live payments are explicitly approved.

## Open decisions for the founder
1. **Pre-consent visibility.** Companies currently see title, company and relationship before the prospect confirms. Less is more private; more helps companies decide.
2. **Meeting verification evidence.** What counts as proof (calendar invite, CRM record, prospect confirmation) and how long a company has to dispute after verification.
3. **Deal bonus fee.** Currently the same 20% as meetings.
4. **Launch geography and law.** Referral-fee disclosure rules, data-protection law (GDPR/UK GDPR/CCPA) and the tax and contractor status of Scouts need legal review before launch.
5. **Exclusion probing.** A Scout could test domains to learn a company's customer list from rejections. Mitigation options: delay or generalize the rejection reason.
6. **Repository license** for the public repo.
7. **Final brand name** (`src/config/brand.ts`).
