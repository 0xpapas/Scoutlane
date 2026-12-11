# Roadmap

Goal of the first real milestone: **one company pays for one successful introduction through Scoutlane.** Each step is independently shippable and tested. Nothing is deployed publicly, and no real payment is processed, without founder approval.

## Done
- [x] **M1 Foundation** (recruiting prototype, tag `recruiting-m1`): stack, design system, schema patterns, security test harness.
- [x] **M1.5 Pivot to warm introductions** (this release): new schema and rules, all public, Scout, Company and Admin pages, the full introduction journey clickable on an in-memory demo backend, 38 tests.

## Phase 1: Companies publish campaigns
- [ ] **M2 Accounts and persistence**: Supabase dev + staging projects; magic-link sign-in; `proxy.ts` session refresh; onboarding (company creation, Scout application); `queries.ts`/`actions.ts` switched from the demo store to Supabase; `seed.sql` from fixtures; route guards per role.
- [ ] Campaign editing for drafts; logo upload; campaign review queue wired to email.

## Phase 2: Scouts browse and submit
- [ ] Scout application and verification (employment evidence).
- [ ] Prospect identifier hashing on the server (`IDENTIFIER_PEPPER`); duplicate pre-check before submitting.

## Phase 3: Companies approve and track meetings
- [ ] Prospect consent email (Resend) with a signed, single-use link; reminders and expiry.
- [ ] Notifications by email; team invitations.
- [ ] Meeting times stored with time zones from the user's browser.

## Phase 4: Scoutlane verifies outcomes and manages rewards
- [ ] Meeting-verification evidence (decided by the founder) and dispute window.
- [ ] Manual invoicing to the first company outside the app, recorded against the simulated ledger. **This is the first-dollar milestone.**
- [ ] Reputation shown to companies; suspicious-activity rules.
- [ ] Prospect privacy portal: withdraw consent, access, deletion.

## Phase 5: Integrations and automation (each needs founder approval)
- [ ] Stripe Connect payouts and company billing: **real money, explicit approval required**
- [ ] CRM integrations (Salesforce, HubSpot) to verify meetings and deals
- [ ] Campaign/Scout matching and recommendations
- [ ] Enterprise features: SSO, granular permissions, volume pricing

## Known gaps in this release
- No sign-in: each workspace acts as a fixed demo identity; demo changes reset on server restart.
- Settings pages that need accounts show what will be there, not working controls.
- Meeting times entered in a form are read in the server's time zone and shown in UTC.
- Messaging between companies and Scouts is not built.
