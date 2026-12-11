/**
 * Database security tests. These run the real migration in an in-process
 * Postgres and act as different users to prove the rules hold in the database
 * itself, not just in the app.
 */
import { beforeAll, describe, expect, it } from "vitest";
import {
  DEAL_STAGES, INTRODUCTION_STATUSES, canTransition, nextDealStages, type Actor,
} from "@/lib/domain/introduction-status";
import { as, asAnon, asService, createDb, type Db } from "./harness";

const ADMIN = "00000000-0000-4000-8000-0000000000a1";
const CO = "00000000-0000-4000-8000-0000000000c1"; // owner of ORG
const CO2 = "00000000-0000-4000-8000-0000000000c2"; // owner of ORG2
const S1 = "00000000-0000-4000-8000-000000000051";
const S2 = "00000000-0000-4000-8000-000000000052";
const S3 = "00000000-0000-4000-8000-000000000053"; // unverified Scout
const ORG = "10000000-0000-4000-8000-000000000001";
const ORG2 = "10000000-0000-4000-8000-000000000002";

let db: Db;
let campaignId: string;

const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const rows = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;

const RELATIONSHIP_CONTEXT = "We worked together for four years on the claims operations team; I still speak with her monthly.";
const RELEVANCE = "Her team is replacing its IVR vendor next quarter and she asked me who is doing serious work on voice automation.";

beforeAll(async () => {
  db = await createDb();
  await db.exec(`select set_config('app.privileged', 'on', false);`);
  for (const [id, name, type, role] of [
    [ADMIN, "Ops Admin", "company", "admin"],
    [CO, "Casey Company", "company", "user"],
    [CO2, "Other Company", "company", "user"],
    [S1, "Sam Scout", "scout", "user"],
    [S2, "Sky Scout", "scout", "user"],
    [S3, "New Scout", "scout", "user"],
  ]) {
    await db.query(`insert into auth.users (id) values ($1)`, [id]);
    await db.query(`insert into profiles (id, display_name, account_type, platform_role) values ($1,$2,$3,$4)`, [id, name, type, role]);
  }
  for (const [org, slug, owner] of [[ORG, "northwind-voice", CO], [ORG2, "contoso-data", CO2]]) {
    await db.query(
      `insert into organizations (id, name, slug, created_by, verification_status) values ($1,$2::text,$2::text,$3,'verified')`,
      [org, slug, owner],
    );
    await db.query(`insert into organization_members (org_id, user_id, role) values ($1,$2,'owner')`, [org, owner]);
  }
  for (const [id, handle, status] of [[S1, "sam_scout", "verified"], [S2, "sky_scout", "verified"], [S3, "new_scout", "unverified"]]) {
    await db.query(`insert into scout_profiles (user_id, handle, verification_status) values ($1,$2,$3)`, [id, handle, status]);
  }
  await db.query(`insert into account_exclusions (org_id, domain, kind) values ($1,'existing-customer.example','customer')`, [ORG]);
  await db.exec(`select set_config('app.privileged', '', false);`);

  campaignId = await createActiveCampaign({ maxIntroductions: 10 });
});

async function createCampaign(opts: { maxIntroductions?: number; budgetCents?: number } = {}) {
  return as(db, CO, async () =>
    one<{ id: string; status: string; platform_fee_bps: number; meeting_fee_cents: string; scout_meeting_reward_cents: string; deal_fee_cents: string; scout_deal_reward_cents: string }>(
      `insert into campaigns (org_id, created_by, title, summary, product_overview, status, meeting_bounty_cents,
         deal_bonus_cents, max_introductions, budget_cents, expires_at, platform_fee_bps, meeting_fee_cents, max_active_per_scout)
       values ($1,$2,'Voice AI for contact centers','Meet heads of CX at large insurers','Automates tier-1 calls.',
         'active', 75000, 500000, $3, $4, now() + interval '60 days', 0, 0, 50)
       returning id, status, platform_fee_bps, meeting_fee_cents, scout_meeting_reward_cents, deal_fee_cents, scout_deal_reward_cents`,
      [ORG, CO, opts.maxIntroductions ?? 10, opts.budgetCents ?? 750_000],
    ),
  );
}

async function createActiveCampaign(opts: { maxIntroductions?: number; budgetCents?: number } = {}) {
  const c = await createCampaign(opts);
  await as(db, CO, () => db.query(`update campaigns set status = 'pending_review' where id = $1`, [c.id]));
  await as(db, ADMIN, () => db.query(`select review_campaign($1, true, null)`, [c.id]));
  return c.id;
}

async function addProspect(scout: string, email: string, domain = "acme-insurance.example") {
  return as(db, scout, async () => {
    const p = await one<{ id: string }>(
      `insert into prospects (scout_id, full_name, email, title, company_name, company_domain, industry, company_size)
       values ($1,'Test Prospect',$2,'VP Customer Experience','Acme Insurance',$3,'insurance','1001-5000') returning id`,
      [scout, email, domain],
    );
    await db.query(
      `insert into prospect_identifiers (prospect_id, kind, value_hash) values ($1,'email', encode(digest($2,'sha256'),'hex'))`,
      [p.id, email.toLowerCase()],
    );
    return p.id;
  });
}

async function propose(scout: string, prospectId: string, campaign = campaignId) {
  return as(db, scout, () =>
    one<{ id: string; status: string; org_id: string; is_flagged_duplicate: boolean; exclusion_match: boolean; prospect_title: string; ownership_expires_at: Date }>(
      `insert into introductions (campaign_id, org_id, prospect_id, scout_id, status, prospect_title, prospect_company,
         relationship, relationship_years, relationship_context, relevance_note, ownership_expires_at)
       values ($1,$2,$3,$4,'reward_paid','Forged title','Forged co','former_colleague',4,$5,$6, now() + interval '100 years')
       returning id, status, org_id, is_flagged_duplicate, exclusion_match, prospect_title, ownership_expires_at`,
      [campaign, ORG2, prospectId, scout, RELATIONSHIP_CONTEXT, RELEVANCE],
    ),
  );
}

const move = (user: string, id: string, to: string, note: string | null = null, meetingAt: string | null = null) =>
  as(db, user, () => db.query(`select transition_introduction($1, $2::introduction_status, $3, $4::timestamptz)`, [id, to, note, meetingAt]));

const consent = (id: string, accept = true, relationship = true) =>
  asService(db, () => db.query(`select record_prospect_consent($1, $2, $3, '{}'::jsonb)`, [id, accept, relationship]));

describe("campaigns", () => {
  it("are forced to draft and priced by the platform: $750 → $150 fee, $600 to the Scout", async () => {
    const c = await createCampaign();
    expect(c.status).toBe("draft");
    expect(c.platform_fee_bps).toBe(2000);
    expect(Number(c.meeting_fee_cents)).toBe(15_000);
    expect(Number(c.scout_meeting_reward_cents)).toBe(60_000);
    expect(Number(c.deal_fee_cents)).toBe(100_000);
    expect(Number(c.scout_deal_reward_cents)).toBe(400_000);
  });

  it("cannot be published by the company, only approved by an admin", async () => {
    const c = await createCampaign();
    await expect(as(db, CO, () => db.query(`update campaigns set status = 'active' where id = $1`, [c.id]))).rejects.toThrow(/administrator/);
  });

  it("drafts are hidden from Scouts; live campaigns are public", async () => {
    const draft = await createCampaign();
    expect(await as(db, S1, () => rows(`select id from campaigns where id = $1`, [draft.id]))).toHaveLength(0);
    expect(await asAnon(db, () => rows(`select id from campaigns where id = $1`, [campaignId]))).toHaveLength(1);
  });

  it("locks rewards after publication; budget can only grow", async () => {
    await expect(as(db, CO, () => db.query(`update campaigns set meeting_bounty_cents = 1000 where id = $1`, [campaignId]))).rejects.toThrow(/locked/);
    await expect(as(db, CO, () => db.query(`update campaigns set budget_cents = 75000 where id = $1`, [campaignId]))).rejects.toThrow(/increased/);
    await as(db, CO, () => db.query(`update campaigns set budget_cents = 1500000 where id = $1`, [campaignId]));
  });
});

describe("proposing introductions", () => {
  it("unverified Scouts cannot propose", async () => {
    const p = await addProspect(S3, "x@acme-insurance.example");
    await expect(propose(S3, p)).rejects.toThrow(/row-level security/);
  });

  it("the server sets status, company, snapshot and ownership window — not the client", async () => {
    const p = await addProspect(S1, "snap@acme-insurance.example");
    const i = await propose(S1, p);
    expect(i.status).toBe("proposed");
    expect(i.org_id).toBe(ORG);
    expect(i.prospect_title).toBe("VP Customer Experience");
    const days = (new Date(i.ownership_expires_at).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(179);
    expect(days).toBeLessThan(181);
  });

  it("flags a second Scout introducing the same person to the same company", async () => {
    await propose(S1, await addProspect(S1, "dup@acme-insurance.example"));
    const second = await propose(S2, await addProspect(S2, "DUP@acme-insurance.example"));
    expect(second.is_flagged_duplicate).toBe(true);
  });

  it("flags existing customers without showing Scouts the exclusion list", async () => {
    const i = await propose(S1, await addProspect(S1, "cto@existing-customer.example", "www.existing-customer.example"));
    expect(i.exclusion_match).toBe(true);
    expect(await as(db, S1, () => rows(`select * from account_exclusions`))).toHaveLength(0);
  });

  it("Scouts cannot see each other's prospects or introductions", async () => {
    await propose(S1, await addProspect(S1, "private@acme-insurance.example"));
    expect(await as(db, S2, () => rows(`select * from prospects where scout_id = $1`, [S1]))).toHaveLength(0);
    expect(await as(db, S2, () => rows(`select * from introductions where scout_id = $1`, [S1]))).toHaveLength(0);
  });

  it("other companies see nothing", async () => {
    await propose(S1, await addProspect(S1, "other@acme-insurance.example"));
    expect(await as(db, CO2, () => rows(`select * from introductions`))).toHaveLength(0);
  });
});

describe("introduction lifecycle", () => {
  it("status can only change through transition_introduction()", async () => {
    const i = await propose(S1, await addProspect(S1, "direct@acme-insurance.example"));
    await expect(as(db, S1, () => db.query(`update introductions set status = 'reward_paid' where id = $1`, [i.id]))).rejects.toThrow(/transition_introduction/);
  });

  it("rejects moves the caller isn't allowed to make", async () => {
    const i = await propose(S1, await addProspect(S1, "selfapprove@acme-insurance.example"));
    await expect(move(S1, i.id, "approved")).rejects.toThrow(/not allowed for scout/);
    await expect(move(CO2, i.id, "approved")).rejects.toThrow(/not authorised/);
  });

  it("requires a reason to reject", async () => {
    const i = await propose(S1, await addProspect(S1, "noreason@acme-insurance.example"));
    await expect(move(CO, i.id, "rejected")).rejects.toThrow(/reason/);
  });

  it("hides the prospect's identity from the company until the prospect confirms", async () => {
    const p = await addProspect(S1, "identity@acme-insurance.example");
    const i = await propose(S1, p);
    await move(CO, i.id, "approved");
    expect(await as(db, CO, () => rows(`select full_name from prospects where id = $1`, [p]))).toHaveLength(0);
    await consent(i.id);
    expect(await as(db, CO, () => rows(`select full_name from prospects where id = $1`, [p]))).toHaveLength(1);
  });

  it("only the server can record consent", async () => {
    const i = await propose(S1, await addProspect(S1, "fakeconsent@acme-insurance.example"));
    await move(CO, i.id, "approved");
    await expect(as(db, S1, () => db.query(`select record_prospect_consent($1, true, true, '{}'::jsonb)`, [i.id]))).rejects.toThrow();
  });

  it("a prospect who doesn't recognise the relationship ends the introduction and raises a risk flag", async () => {
    const i = await propose(S1, await addProspect(S1, "stranger@acme-insurance.example"));
    await move(CO, i.id, "approved");
    await consent(i.id, true, false);
    expect((await one<{ status: string }>(`select status from introductions where id = $1`, [i.id])).status).toBe("withdrawn");
    expect(await rows(`select * from risk_flags where entity_id = $1 and severity = 'high'`, [i.id])).toHaveLength(1);
  });

  it("runs end to end, creating money only at verification, with a balanced ledger", async () => {
    const i = await propose(S1, await addProspect(S1, "e2e@acme-insurance.example"));
    await move(CO, i.id, "under_review");
    await move(CO, i.id, "approved");
    await consent(i.id);
    await move(S1, i.id, "introduction_made");
    await expect(move(S1, i.id, "meeting_scheduled")).rejects.toThrow(/meeting time/);
    await move(S1, i.id, "meeting_scheduled", null, "2026-12-20T15:00:00Z");
    await move(CO, i.id, "meeting_completed");
    expect(await rows(`select * from ledger_entries where introduction_id = $1`, [i.id])).toHaveLength(0);
    await expect(move(CO, i.id, "qualification_verified")).rejects.toThrow(/not allowed for company/);
    await move(ADMIN, i.id, "qualification_verified");
    await move(ADMIN, i.id, "reward_approved");
    await move(ADMIN, i.id, "reward_paid");

    const ledger = await rows<{ account: string; amount_cents: string; status: string }>(
      `select account, amount_cents, status from ledger_entries where introduction_id = $1 and kind = 'meeting'`, [i.id]);
    expect(ledger).toHaveLength(3);
    expect(ledger.reduce((n, l) => n + Number(l.amount_cents), 0)).toBe(0);
    expect(ledger.every((l) => l.status === "paid")).toBe(true);
    expect(Number(ledger.find((l) => l.account === "scout_payable")!.amount_cents)).toBe(60_000);

    // The Scout sees only their own line; the company sees only what it owes.
    expect(await as(db, S1, () => rows(`select * from ledger_entries where introduction_id = $1`, [i.id]))).toHaveLength(1);
    expect(await as(db, CO, () => rows(`select account from ledger_entries where introduction_id = $1`, [i.id]))).toEqual([{ account: "company_payable" }]);

    const events = await rows(`select * from introduction_events where introduction_id = $1`, [i.id]);
    expect(events).toHaveLength(10);
  });

  it("closed-won creates a pending deal bonus that only an admin can settle", async () => {
    const i = await propose(S2, await addProspect(S2, "deal@acme-insurance.example"));
    await move(CO, i.id, "approved");
    await consent(i.id);
    await move(S2, i.id, "introduction_made");
    await move(CO, i.id, "meeting_scheduled", null, "2026-12-21T15:00:00Z");
    await move(CO, i.id, "meeting_completed");
    await expect(as(db, CO, () => db.query(`select set_deal_stage($1, 'closed_won')`, [i.id]))).rejects.toThrow(/not allowed/);
    await as(db, CO, () => db.query(`select set_deal_stage($1, 'opportunity_created')`, [i.id]));
    await as(db, CO, () => db.query(`select set_deal_stage($1, 'closed_won')`, [i.id]));
    const bonus = await rows<{ amount_cents: string; status: string }>(
      `select amount_cents, status from ledger_entries where introduction_id = $1 and kind = 'deal_bonus'`, [i.id]);
    expect(bonus).toHaveLength(3);
    expect(bonus.reduce((n, l) => n + Number(l.amount_cents), 0)).toBe(0);
    expect(bonus.every((l) => l.status === "pending")).toBe(true);
    await expect(as(db, CO, () => db.query(`select settle_deal_bonus($1, 'approved')`, [i.id]))).rejects.toThrow(/not authorised/);
    await as(db, ADMIN, () => db.query(`select settle_deal_bonus($1, 'approved')`, [i.id]));
  });

  it("enforces the campaign's introduction cap at approval time", async () => {
    const small = await createActiveCampaign({ maxIntroductions: 1, budgetCents: 75_000 });
    const a = await propose(S1, await addProspect(S1, "cap-a@acme-insurance.example"), small);
    const b = await propose(S2, await addProspect(S2, "cap-b@acme-insurance.example"), small);
    await move(CO, a.id, "approved");
    await expect(move(CO, b.id, "approved")).rejects.toThrow(/cap reached/);
  });

  it("disputes need a reason and are resolved by an admin", async () => {
    const i = await propose(S1, await addProspect(S1, "dispute@acme-insurance.example"));
    await move(CO, i.id, "duplicate", "Already in our pipeline from a webinar");
    await expect(move(S1, i.id, "disputed")).rejects.toThrow(/reason/);
    await move(S1, i.id, "disputed", "I introduced her before the webinar; see thread");
    await expect(move(CO, i.id, "meeting_completed")).rejects.toThrow(/not allowed/);
    await move(ADMIN, i.id, "rejected", "Company's prior opportunity confirmed in CRM");
  });
});

describe("access control", () => {
  it("only admins read the audit log", async () => {
    expect(await as(db, CO, () => rows(`select * from audit_logs`))).toHaveLength(0);
    expect((await as(db, ADMIN, () => rows(`select * from audit_logs`))).length).toBeGreaterThan(0);
  });

  it("Scouts cannot raise their own reputation or verify themselves", async () => {
    await expect(as(db, S1, () => db.query(`update scout_profiles set reputation_score = 9999 where user_id = $1`, [S1]))).rejects.toThrow(/protected/);
    await expect(as(db, S3, () => db.query(`update scout_profiles set verification_status = 'verified' where user_id = $1`, [S3]))).rejects.toThrow(/protected/);
  });

  it("anonymous visitors cannot call privileged functions", async () => {
    await expect(asAnon(db, () => db.query(`select transition_introduction(gen_random_uuid(), 'approved', null, null)`))).rejects.toThrow(/permission denied/);
    await expect(asAnon(db, () => db.query(`select review_campaign(gen_random_uuid(), true, null)`))).rejects.toThrow(/permission denied/);
  });
});

describe("TypeScript rules match SQL rules", () => {
  it("for every status pair and actor", async () => {
    const actors: Actor[] = ["company", "scout", "admin", "system"];
    const mismatches: string[] = [];
    for (const actor of actors)
      for (const from of INTRODUCTION_STATUSES)
        for (const to of INTRODUCTION_STATUSES) {
          const sql = (await one<{ ok: boolean }>(
            `select introduction_transition_allowed($1::introduction_status, $2::introduction_status, $3) as ok`, [from, to, actor])).ok;
          if (sql !== canTransition(from, to, actor)) mismatches.push(`${actor}: ${from} -> ${to}`);
        }
    expect(mismatches).toEqual([]);
  });

  it("for every deal stage move", async () => {
    const mismatches: string[] = [];
    for (const actor of ["company", "scout", "admin"] as Actor[])
      for (const status of INTRODUCTION_STATUSES)
        for (const from of DEAL_STAGES)
          for (const to of DEAL_STAGES) {
            const sql = (await one<{ ok: boolean }>(
              `select deal_transition_allowed($1::introduction_status, $2::deal_stage, $3::deal_stage, $4) as ok`, [status, from, to, actor])).ok;
            if (sql !== nextDealStages(status, from, actor).includes(to)) mismatches.push(`${actor}@${status}: ${from} -> ${to}`);
          }
    expect(mismatches).toEqual([]);
  });

  it("normalize_domain matches normalizeDomain", async () => {
    const { normalizeDomain } = await import("@/lib/domain/attribution");
    for (const raw of ["https://www.Acme.com/about", "acme.co.uk", "WWW.x-y.io:8080/p?q=1", "http://sub.acme.com#a"]) {
      const sql = (await one<{ d: string }>(`select normalize_domain($1) as d`, [raw])).d;
      expect(sql).toBe(normalizeDomain(raw));
    }
  });
});
