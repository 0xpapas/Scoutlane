# Scoutlane

> Working name. **Your network is your advantage.** A B2B warm-introduction marketplace: companies publish campaigns describing the customers they want to meet; verified independent professionals ("Scouts") introduce decision-makers they genuinely know; companies pay a fixed reward only for qualified meetings that actually happen.

**Status:** Milestone 1.5 (pivot from the earlier recruiting prototype). Every page is built and the full journey is clickable on fictional data held in memory; the database schema, security policies and business rules are implemented and tested. Sign-in and persistence connect in Milestone 2. **Payments are simulated. No real money moves.**

## Quick start

Requirements: Node 22+.

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + all tests
```

No accounts or API keys are needed. The database tests run the real migration in an in-process Postgres (PGlite), so Docker is not required.

## Try the core journey (about 3 minutes)

Use **Demo workspaces** in the header to switch between the three sides. Demo changes live in server memory and reset when the dev server restarts (or via Admin → Platform settings → Reset demo data).

1. **Scout:** open any campaign → *Propose an introduction* → fill in the form.
2. **Company:** *Introduction inbox* → open it → *Approve introduction*. The prospect's name is still hidden.
3. **Prospect:** back on the Scout's introduction page, follow *Open the prospect's page (demo)* → tick the relationship → *Yes, introduce me*.
4. **Scout:** *I've made the introduction* → record a meeting time.
5. **Company:** the name is now visible → *Meeting took place*.
6. **Admin:** *Payments* → *Verify meeting* → *Approve reward* → *Mark paid*. The ledger shows −$750 company, +$600 Scout, +$150 platform.

## What's here

| Path | Purpose |
| --- | --- |
| `src/app/` | Pages: public site, `/scout`, `/company`, `/admin`, `/consent/[id]` |
| `src/components/` | Design system (`ui/`), layout, marketplace and dashboard components |
| `src/config/brand.ts` | Product name, tagline and terminology: change the brand here |
| `src/lib/domain/` | Business rules: fees, introduction lifecycle, campaign capacity, attribution |
| `src/lib/validation/` | Input validation (zod) |
| `src/server/queries.ts` | Reads: the only place pages get data from |
| `src/server/actions.ts` | Writes (Server Actions), validated with zod |
| `src/server/demo-store.ts` | In-memory demo backend (replaced by Supabase in M2) |
| `src/data/fixtures.ts` | Fictional demonstration data |
| `supabase/migrations/` | Database schema, row-level security, privileged functions |
| `supabase/tests/` | Security tests against the real schema |

## Documentation

[PRODUCT_SPEC](PRODUCT_SPEC.md) · [MIGRATION_PLAN](MIGRATION_PLAN.md) · [ARCHITECTURE](ARCHITECTURE.md) · [DATABASE_SCHEMA](DATABASE_SCHEMA.md) · [ROADMAP](ROADMAP.md) · [SECURITY](SECURITY.md) · [CHANGELOG](CHANGELOG.md) · [CLAUDE.md](CLAUDE.md) (engineering conventions)

The recruiting prototype that preceded this is preserved at git tag `recruiting-m1`.

## License

Not yet chosen (see open decisions in PRODUCT_SPEC.md). Until a license is added, all rights are reserved.
