# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com); dates in UTC.

## [0.2.0] - 2026-12-11 (Pivot: B2B warm-introduction marketplace)
### Changed
- Homepage is now the marketplace: centred headline, search, industry chips and bounty cards (company, sector, status, target industries, reward, bonus, decision-makers, availability). Off-white, minimal design with restrained color; compact navigation (Explore bounties, For companies, How it works, Sign in, Get started); demo workspace links moved to the top strip; theme toggle moved to the footer. Public listings are called "bounties".
- Product pivoted from recruiting bounties to warm B2B introductions. Recruiting code removed (preserved at tag `recruiting-m1`). See MIGRATION_PLAN.md for what was kept, changed and replaced.
- Default platform fee is now 20%, included in the company's reward, with no minimum.
- Brand name, tagline and terminology now come from `src/config/brand.ts`.

### Added
- Database migration (replaces the unapplied recruiting schema): 26 tables with RLS; campaigns with target accounts and private exclusion lists; prospects with hashed identifiers and per-introduction consent; a 16-status introduction lifecycle plus a separate deal-stage track; meeting and deal-bonus ledger lines; budget, cap and per-Scout limits enforced in the database.
- Pages: home, how it works, for companies, for Scouts, campaign marketplace and detail, introduction form, prospect consent page, pricing, sign-in/up, company and Scout profiles; Scout workspace (8 pages), Company workspace (10 pages incl. campaign builder with live fee split), Admin console (10 pages incl. payments ledger, disputes and audit log).
- In-memory demo backend (`src/server/demo-store.ts`) and Server Actions so the whole journey can be clicked through without accounts. Actions are disabled on hosted deployments.
- Fictional demo data: 9 campaigns from 6 companies, 7 Scouts and 15 introductions covering every status.
- Tests: 38 (domain rules; database security; TS/SQL rule parity across every status, actor and deal-stage move).

### Dependencies
- None added.

## [0.1.0] - 2026-12-11 (Milestone 1: Foundation)
### Added
- Next.js 16 + TypeScript + Tailwind v4 application with an original design system (light and dark mode).
- Pages: landing, marketplace with filters, bounty detail, submission portal, employer dashboard with pipeline, new-bounty form with live fee split, scout dashboard with status timelines, earnings ledger, scout and company profiles, admin console, sign-in/up.
- Database migration: 23 tables, row-level security on all, privileged functions for lifecycle, review and verification; simulated double-entry ledger; append-only audit log; private résumé storage.
- Domain modules: fee split, 13-state submission lifecycle, attribution and duplicate detection, validation schemas.
- Tests: 34 (domain rules; database security against the real schema; TS/SQL lifecycle parity).
- Documentation set.

### Dependencies (why)
- `@supabase/supabase-js`, `@supabase/ssr`: database/auth client · `zod`: validation · `clsx`, `tailwind-merge`, `class-variance-authority`: shadcn/ui conventions · `lucide-react`: icons · `server-only`: prevents server code from reaching the browser · dev: `vitest` (tests), `@electric-sql/pglite` (in-process Postgres for schema tests).
