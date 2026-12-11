# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com); dates in UTC.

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
