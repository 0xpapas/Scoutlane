# Migration plan: recruiting bounties → Scoutlane introductions

Written 2026-12-11. The recruiting version is saved in git as the tag `recruiting-m1` (commit `c3e315a`).
All pivot work happens on the branch `pivot/scoutlane-introductions`.

## Why this is mostly a rewrite of the business layer, not the foundation

The recruiting product and the introduction product have the same *shape*: a company posts a paid
request, an independent person proposes someone from their network, the company moves that proposal
through stages, and money is owed only once a verified outcome happens. So the foundation carries over
almost unchanged. What changes is every business rule that sits on top of it: what's being proposed,
what the stages are, what triggers payment, and what privacy rules protect the person being introduced.

## Audit result, file by file

| Area | Decision | Why |
|---|---|---|
| Next.js / Tailwind / TypeScript / test setup | **Keep** | Stack is unchanged. |
| Design tokens (`globals.css`), UI primitives (`components/ui/*`) | **Keep**, small additions | Already restrained, enterprise-style, light + dark. |
| Theme toggle, page header, container | **Keep** | Generic. |
| Logo + product name | **Replace** with a config file (`src/config/brand.ts`) | Name, tagline and colours must be changeable in one place. |
| `money.ts` (integer cents, fee split) | **Keep**, rename types, default fee 20% with no minimum | Same maths: company pays $750, Scout gets $600, platform keeps $150. |
| `submission-status.ts` (13 hiring stages) | **Replace** with `introduction-status.ts` | New 10-step lifecycle + 9 side states, a separate deal-outcome track, and new rules on who may move what. |
| `attribution.ts` (first-to-submit wins, hashed identifiers) | **Keep logic**, rename candidate → prospect, add company-domain matching | Same duplicate problem; plus companies' existing customer lists. |
| `identity-hash.ts` | **Keep** | Unchanged. |
| `sectors.ts` (AI, web3…) | **Replace** with `industries.ts` | Targeting is now by prospect industry, company size, region and job title. |
| Validation schemas | **Replace** | New forms: campaigns, introductions, transitions. |
| Fixtures (bounties, candidates) | **Replace** | New fictional companies, campaigns, Scouts, prospects. |
| `server/queries.ts` (single data-access layer) | **Keep pattern**, rewrite functions | Pages still only read through this file. |
| Database migration | **Replace** (see below) | Most tables change meaning. |
| Database security tests (PGlite) | **Keep harness**, rewrite tests | Same approach, new rules. |
| Bounty list, submission form, pipeline board, bounty form | **Replace** | Recruiting-specific. Structure reused where it fit. |
| All recruiting pages | **Replace** | New page map below. |
| Docs | **Rewrite** | Product, schema, roadmap all change. |

### Why the database migration is replaced instead of "migrated"

Our rule is that migrations are append-only *once applied to a shared database*. The recruiting schema
was never applied anywhere: there is no Supabase project, no production data, no users. Writing a second
migration that drops 23 tables just to create new ones would leave a confusing history for no benefit.
So the initial migration is replaced. The old file remains in git history at `recruiting-m1`.
From the moment a shared database exists, the append-only rule applies again.

## Terminology map (applied by hand, not find-and-replace)

| Recruiting | Scoutlane | Notes |
|---|---|---|
| Employer / organization | Company | DB table stays `organizations` (generic, supports teams). |
| Scout (recruiter) | Scout | Same role, different network. |
| Bounty / job posting | Campaign | Adds targeting, budget and caps. |
| Candidate | Prospect | The decision-maker being introduced. More privacy, not less. |
| Submission | Introduction | |
| Interview | Sales meeting | |
| Hire / placement | Qualified meeting (reward) and Closed deal (bonus) | Two payable events instead of one. |
| Guarantee period | Qualification verification | Reward is payable after the meeting is verified, not after 90 days. |
| Hiring pipeline | Introduction pipeline + Sales pipeline | |

## Key design decisions (plain English)

1. **Two tracks per introduction.** The *introduction status* tracks the path to the meeting reward
   (proposed → … → reward paid). A separate *deal stage* tracks what happens afterwards (opportunity →
   closed won / lost). Sales cycles take months; the Scout's meeting reward shouldn't wait for them.
2. **Double opt-in, in this order:** the company approves first, seeing only the prospect's job title,
   company and the Scout's relationship description (no name or contact details). Then the prospect
   confirms by link. Only after that does the company see who it is. This avoids asking a prospect to
   consent to a company that turns out not to want the meeting. *(Founder decision #3.)*
3. **No reward for contact details.** Money is created in the ledger only when a meeting has happened,
   the company has confirmed it, and Scoutlane has verified it.
4. **Budgets are enforced at approval time.** A company can't approve more introductions than its
   budget and introduction cap can pay for, so it can never owe more than it agreed to.
5. **Existing-customer exclusions are private.** Companies upload domains of current customers and open
   opportunities. Scouts never see this list; an introduction to a matching account is flagged for the
   company automatically.
6. **Working end-to-end demo before real accounts.** Until Supabase is connected, a small in-memory demo
   store lets you click the whole journey: a Scout proposes, the company approves, the prospect confirms,
   the meeting happens, an admin approves and "pays" the reward. It resets when the server restarts.
   The real database (with the same rules) is tested separately.

## New page map

- **Public:** home, how it works, for companies, for Scouts, campaign marketplace, campaign page,
  pricing, sign in, registration, company and Scout profiles, prospect consent page.
- **Scout (`/scout`):** overview, discover, saved, my introductions (+ detail), earnings, notifications,
  profile, settings.
- **Company (`/company`):** overview, create campaign, campaigns, introduction inbox (+ detail),
  meetings, sales pipeline, spending & billing, analytics, team, settings.
- **Admin (`/admin`):** overview, verification, companies, Scouts, campaign moderation, introduction
  monitoring, payments, disputes, audit log, settings.

## Out of scope for this milestone (by instruction)

CRM integrations, AI matching, live payments, automation, public deployment.
