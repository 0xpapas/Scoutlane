import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, type Db } from "./harness";

const ADMIN = "00000000-0000-4000-8000-0000000000a1";
const EMP = "00000000-0000-4000-8000-0000000000e1";
const EMP2 = "00000000-0000-4000-8000-0000000000e2";
const S1 = "00000000-0000-4000-8000-0000000000s1".replace("s1", "51");
const S2 = "00000000-0000-4000-8000-000000000052";
const S3 = "00000000-0000-4000-8000-000000000053"; // unverified scout
const ORG = "10000000-0000-4000-8000-000000000001";
const ORG2 = "10000000-0000-4000-8000-000000000002";

let db: Db;
let bountyId: string;

const one = async <T>(sql: string, params: unknown[] = []) =>
  (await db.query<T>(sql, params)).rows[0];

beforeAll(async () => {
  db = await createDb();
  // Seed as superuser in a privileged context.
  await db.exec(`select set_config('app.privileged', 'on', false);`);
  for (const [id, name, type, role] of [
    [ADMIN, "Ops Admin", "employer", "admin"],
    [EMP, "Erin Employer", "employer", "user"],
    [EMP2, "Other Employer", "employer", "user"],
    [S1, "Sam Scout", "scout", "user"],
    [S2, "Sky Scout", "scout", "user"],
    [S3, "New Scout", "scout", "user"],
  ]) {
    await db.query(`insert into auth.users (id) values ($1)`, [id]);
    await db.query(
      `insert into profiles (id, display_name, account_type, platform_role) values ($1,$2,$3,$4)`,
      [id, name, type, role],
    );
  }
  for (const [org, slug, owner] of [
    [ORG, "northwind-labs", EMP],
    [ORG2, "contoso-chain", EMP2],
  ]) {
    await db.query(
      `insert into organizations (id, name, slug, created_by, verification_status) values ($1,$2::text,$2::text,$3,'verified')`,
      [org, slug, owner],
    );
    await db.query(`insert into organization_members (org_id, user_id, role) values ($1,$2,'owner')`, [org, owner]);
  }
  for (const [id, handle, status] of [
    [S1, "sam_scout", "verified"],
    [S2, "sky_scout", "verified"],
    [S3, "new_scout", "unverified"],
  ]) {
    await db.query(
      `insert into scout_profiles (user_id, handle, verification_status) values ($1,$2,$3)`,
      [id, handle, status],
    );
  }
  await db.exec(`select set_config('app.privileged', '', false);`);
});

async function addCandidate(scout: string, email: string) {
  return as(db, scout, async () => {
    const c = await one<{ id: string }>(
      `insert into candidates (scout_id, full_name, email) values ($1,'Test Person',$2) returning id`,
      [scout, email],
    );
    await db.query(
      `insert into candidate_identifiers (candidate_id, kind, value_hash) values ($1,'email', encode(digest($2,'sha256'),'hex'))`,
      [c.id, email.toLowerCase()],
    );
    return c.id;
  });
}

async function submit(scout: string, candidateId: string) {
  return as(db, scout, () =>
    one<{ id: string; is_flagged_duplicate: boolean; duplicate_of: string | null }>(
      `insert into submissions (bounty_id, org_id, candidate_id, scout_id, pitch, ownership_expires_at)
       values ($1,$2,$3,$4,$5, now() + interval '100 years') returning id, is_flagged_duplicate, duplicate_of, ownership_expires_at`,
      [bountyId, ORG, candidateId, scout, "Strong distributed-systems engineer, led payments infra migration at a Series C."],
    ),
  );
}

async function grantConsent(submissionId: string) {
  // Done by the server (service role) when the candidate clicks their link.
  await db.exec(`select set_config('app.privileged', 'on', false);`);
  const sub = await one<{ candidate_id: string }>(`select candidate_id from submissions where id = $1`, [submissionId]);
  const c = await one<{ id: string }>(
    `insert into candidate_consents (candidate_id, org_id, bounty_id, status, consent_text_version, granted_at)
     values ($1,$2,$3,'granted','2026-12-v1', now()) returning id`,
    [sub.candidate_id, ORG, bountyId],
  );
  await db.query(`update submissions set consent_id = $1 where id = $2`, [c.id, submissionId]);
  await db.exec(`select set_config('app.privileged', '', false);`);
}

const transition = (user: string, id: string, to: string, note: string | null = null) =>
  as(db, user, () => db.query(`select status from transition_submission($1, $2::submission_status, $3)`, [id, to, note]));

describe("bounties", () => {
  it("new bounties start as drafts with the platform fee applied", async () => {
    const b = await as(db, EMP, () =>
      one<{ id: string; status: string; platform_fee_cents: string; scout_reward_cents: string }>(
        `insert into bounties (org_id, created_by, title, sector, seniority, work_mode, summary, description,
           bounty_amount_cents, platform_fee_bps, platform_fee_cents, status)
         values ($1,$2,'Senior Software Engineer','fintech','senior','remote','Payments platform','Build things',
           2000000, 0, 0, 'published') returning *`,
        [ORG, EMP],
      ),
    );
    bountyId = b.id;
    expect(b.status).toBe("draft");
    expect(Number(b.platform_fee_cents)).toBe(500_000); // $5,000 of $20,000
    expect(Number(b.scout_reward_cents)).toBe(1_500_000); // $15,000
  });

  it("employers cannot publish their own bounty", async () => {
    await as(db, EMP, () => db.query(`update bounties set status = 'pending_review' where id = $1`, [bountyId]));
    await expect(
      as(db, EMP, () => db.query(`update bounties set status = 'published' where id = $1`, [bountyId])),
    ).rejects.toThrow(/administrator/);
  });

  it("drafts are invisible to other organisations and scouts", async () => {
    const rows = await as(db, EMP2, () => db.query(`select id from bounties where id = $1`, [bountyId]));
    expect(rows.rows).toHaveLength(0);
    const scoutRows = await as(db, S1, () => db.query(`select id from bounties where id = $1`, [bountyId]));
    expect(scoutRows.rows).toHaveLength(0);
  });

  it("admin approval publishes, after which economics are locked", async () => {
    await as(db, EMP, () => expect(db.query(`select review_bounty($1, true)`, [bountyId])).rejects.toThrow(/not authorised/));
    await as(db, ADMIN, () => db.query(`select review_bounty($1, true, 'Looks good')`, [bountyId]));
    const visible = await as(db, S1, () => db.query(`select id from bounties where id = $1`, [bountyId]));
    expect(visible.rows).toHaveLength(1);
    await expect(
      as(db, EMP, () => db.query(`update bounties set bounty_amount_cents = 100 where id = $1`, [bountyId])),
    ).rejects.toThrow(/locked/);
  });
});

describe("submissions, consent and attribution", () => {
  let subA: string;

  it("unverified scouts cannot submit", async () => {
    const cid = await addCandidate(S3, "someone@example.com");
    await expect(submit(S3, cid)).rejects.toThrow(/row-level security/);
  });

  it("server sets the ownership window, not the client", async () => {
    const cid = await addCandidate(S1, "Ada.Lovelace@example.com");
    const s = await submit(S1, cid);
    subA = s.id;
    const row = await one<{ days: number }>(
      `select round(extract(epoch from ownership_expires_at - submitted_at) / 86400) as days from submissions where id = $1`,
      [subA],
    );
    expect(Number(row.days)).toBe(180);
    expect(s.is_flagged_duplicate).toBe(false);
  });

  it("employer cannot see a submission until the candidate consents", async () => {
    const before = await as(db, EMP, () => db.query(`select id from submissions where id = $1`, [subA]));
    expect(before.rows).toHaveLength(0);
    await grantConsent(subA);
    const after = await as(db, EMP, () => db.query(`select id from submissions where id = $1`, [subA]));
    expect(after.rows).toHaveLength(1);
    const cand = await as(db, EMP, () => db.query(`select full_name from candidates`));
    expect(cand.rows).toHaveLength(1);
  });

  it("a second scout submitting the same person is flagged as a duplicate", async () => {
    const cid = await addCandidate(S2, "ada.lovelace@example.com");
    const s = await submit(S2, cid);
    expect(s.is_flagged_duplicate).toBe(true);
    expect(s.duplicate_of).toBe(subA);
  });

  it("scouts cannot read each other's candidates or submissions", async () => {
    const c = await as(db, S2, () => db.query(`select email from candidates where scout_id = $1`, [S1]));
    expect(c.rows).toHaveLength(0);
    const s = await as(db, S2, () => db.query(`select id from submissions where id = $1`, [subA]));
    expect(s.rows).toHaveLength(0);
  });

  it("status can only change through transition_submission()", async () => {
    await expect(
      as(db, EMP, () => db.query(`update submissions set status = 'hired' where id = $1`, [subA])),
    ).resolves.toMatchObject({ affectedRows: 0 }); // no update policy for employers
    await expect(
      as(db, S1, () => db.query(`update submissions set status = 'hired' where id = $1`, [subA])),
    ).rejects.toThrow(/transition_submission/);
  });

  it("rejects transitions that skip stages or come from the wrong party", async () => {
    await expect(transition(EMP, subA, "hired")).rejects.toThrow(/not allowed/);
    await expect(transition(S1, subA, "under_review")).rejects.toThrow(/not allowed/);
    await expect(transition(EMP2, subA, "under_review")).rejects.toThrow(/not authorised/);
  });

  it("walks the full lifecycle and produces a balanced simulated ledger", async () => {
    for (const to of [
      "under_review", "accepted_for_screening", "interviewing", "final_interview",
      "offer_extended", "offer_accepted", "hired", "guarantee_period",
    ]) {
      await transition(EMP, subA, to);
    }
    // Employers cannot release payment.
    await expect(transition(EMP, subA, "bounty_payable")).rejects.toThrow(/not allowed/);
    await transition(ADMIN, subA, "bounty_payable");
    await transition(ADMIN, subA, "bounty_paid");

    const ledger = await db.query<{ account: string; amount_cents: string; status: string }>(
      `select account, amount_cents, status from ledger_entries where submission_id = $1`,
      [subA],
    );
    expect(ledger.rows).toHaveLength(3);
    expect(ledger.rows.reduce((sum, r) => sum + Number(r.amount_cents), 0)).toBe(0);
    expect(ledger.rows.every((r) => r.status === "paid")).toBe(true);

    const scoutView = await as(db, S1, () => db.query<{ account: string }>(`select account from ledger_entries`));
    expect(scoutView.rows.map((r) => r.account)).toEqual(["scout_payable"]);

    const history = await db.query<{ from_status: string | null; to_status: string }>(
      `select from_status, to_status from submission_events where submission_id = $1 order by id`,
      [subA],
    );
    expect(history.rows[0]).toMatchObject({ from_status: null, to_status: "submitted" });
    expect(history.rows.at(-1)).toMatchObject({ from_status: "bounty_payable", to_status: "bounty_paid" });
    expect(history.rows).toHaveLength(11);
  });

  it("requires a reason to reject", async () => {
    const cid = await addCandidate(S1, "grace@example.com");
    const s = await submit(S1, cid);
    await expect(transition(EMP, s.id, "rejected")).rejects.toThrow(/reason/);
    await transition(EMP, s.id, "rejected", "Role filled");
  });
});

describe("protected fields and audit", () => {
  it("scouts cannot change their own reputation or verification", async () => {
    await expect(
      as(db, S1, () => db.query(`update scout_profiles set reputation_score = 9999 where user_id = $1`, [S1])),
    ).rejects.toThrow(/protected/);
    await expect(
      as(db, S3, () => db.query(`update scout_profiles set verification_status = 'verified' where user_id = $1`, [S3])),
    ).rejects.toThrow(/protected/);
  });

  it("users cannot promote themselves to admin", async () => {
    await expect(
      as(db, EMP, () => db.query(`update profiles set platform_role = 'admin' where id = $1`, [EMP])),
    ).rejects.toThrow(/protected/);
  });

  it("audit log is visible only to admins", async () => {
    const mine = await as(db, EMP, () => db.query(`select id from audit_logs`));
    expect(mine.rows).toHaveLength(0);
    const all = await as(db, ADMIN, () => db.query(`select action from audit_logs`));
    expect(all.rows.length).toBeGreaterThan(5);
  });

  it("anonymous visitors cannot call privileged functions", async () => {
    await db.exec(`set role anon;`);
    await expect(db.query(`select review_bounty(gen_random_uuid(), true)`)).rejects.toThrow(/permission denied/);
    await db.exec(`reset role;`);
  });
});

describe("TypeScript and SQL agree on lifecycle rules", () => {
  it("every (from, to, actor) triple matches", async () => {
    const { SUBMISSION_STATUSES, canTransition } = await import("@/lib/domain/submission-status");
    const mismatches: string[] = [];
    for (const actor of ["employer", "scout", "admin"] as const)
      for (const from of SUBMISSION_STATUSES)
        for (const to of SUBMISSION_STATUSES) {
          const r = await one<{ ok: boolean }>(
            `select (submission_transition_allowed($1,$2,$3)
                     or ($3 = 'admin' and submission_transition_allowed($1,$2,'employer'))) as ok`,
            [from, to, actor],
          );
          if (r.ok !== canTransition(from, to, actor)) mismatches.push(`${actor}: ${from} -> ${to}`);
        }
    expect(mismatches).toEqual([]);
  });
});
