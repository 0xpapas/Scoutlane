import { describe, expect, it } from "vitest";
import { computeSplit, formatMoney } from "./money";
import { canTransition, nextStatuses, SUBMISSION_STATUSES } from "./submission-status";
import { candidateIdentifiers, normalizeLinkedIn, normalizePhone, ownershipExpiry, resolveAttribution } from "./attribution";
import { bountyDraftSchema, candidateSubmissionSchema } from "@/lib/validation/schemas";

describe("computeSplit", () => {
  it("matches the brief's example: $20k bounty → $15k scout, $5k platform", () => {
    expect(computeSplit(2_000_000)).toEqual({ bountyCents: 2_000_000, platformFeeCents: 500_000, scoutRewardCents: 1_500_000 });
  });
  it("applies the minimum fee to small bounties", () => {
    expect(computeSplit(300_000).platformFeeCents).toBe(100_000);
  });
  it("is configurable", () => {
    expect(computeSplit(1_000_000, { platformFeeBps: 1500, minPlatformFeeCents: 0 }).scoutRewardCents).toBe(850_000);
  });
  it("rejects fractional cents and bounties below the minimum fee", () => {
    expect(() => computeSplit(10.5)).toThrow();
    expect(() => computeSplit(50_000)).toThrow(/minimum/);
  });
  it("formats money", () => {
    expect(formatMoney(1_500_000)).toBe("$15,000");
  });
});

describe("submission lifecycle", () => {
  it("employers advance stage by stage but cannot release payment", () => {
    expect(canTransition("submitted", "under_review", "employer")).toBe(true);
    expect(canTransition("submitted", "hired", "employer")).toBe(false);
    expect(canTransition("guarantee_period", "bounty_payable", "employer")).toBe(false);
  });
  it("only admins release and mark bounties paid", () => {
    expect(canTransition("guarantee_period", "bounty_payable", "admin")).toBe(true);
    expect(canTransition("bounty_payable", "bounty_paid", "admin")).toBe(true);
  });
  it("scouts can only withdraw, and not after an offer is accepted", () => {
    expect(nextStatuses("interviewing", "scout")).toEqual(["withdrawn"]);
    expect(nextStatuses("offer_accepted", "scout")).toEqual([]);
  });
  it("terminal states have no exits", () => {
    for (const actor of ["employer", "scout", "admin"] as const) {
      expect(nextStatuses("bounty_paid", actor)).toEqual([]);
      expect(nextStatuses("withdrawn", actor)).toEqual([]);
    }
  });
  it("every status is reachable from submitted", () => {
    const seen = new Set(["submitted"]);
    const queue = ["submitted"] as (typeof SUBMISSION_STATUSES)[number][];
    while (queue.length) {
      const s = queue.shift()!;
      for (const actor of ["employer", "scout", "admin"] as const)
        for (const n of nextStatuses(s, actor)) if (!seen.has(n)) { seen.add(n); queue.push(n); }
    }
    expect([...seen].sort()).toEqual([...SUBMISSION_STATUSES].sort());
  });
});

describe("attribution", () => {
  const day = 86_400_000;
  const t0 = new Date("2026-06-01T00:00:00Z");
  const prior = [
    { id: "p1", scoutId: "A", orgId: "org", identifiers: ["ada@x.io"], submittedAt: t0, ownershipExpiresAt: ownershipExpiry(t0, 180), status: "rejected" },
  ];
  it("normalises identifiers", () => {
    expect(normalizeLinkedIn("https://www.LinkedIn.com/in/Ada-Lovelace/")).toBe("linkedin:ada-lovelace");
    expect(normalizePhone("+1 (415) 555-0100")).toBe("phone:14155550100");
    expect(candidateIdentifiers({ email: " Ada@X.io " })).toEqual([{ kind: "email", value: "ada@x.io" }]);
  });
  it("first scout keeps ownership inside the window, even after a rejection", () => {
    const r = resolveAttribution({ scoutId: "B", orgId: "org", identifiers: ["ada@x.io"] }, prior, new Date(t0.getTime() + 30 * day));
    expect(r.kind).toBe("duplicate");
  });
  it("ownership lapses after the window", () => {
    const r = resolveAttribution({ scoutId: "B", orgId: "org", identifiers: ["ada@x.io"] }, prior, new Date(t0.getTime() + 181 * day));
    expect(r.kind).toBe("clear");
  });
  it("is scoped to one employer", () => {
    const r = resolveAttribution({ scoutId: "B", orgId: "other", identifiers: ["ada@x.io"] }, prior, t0);
    expect(r.kind).toBe("clear");
  });
});

describe("validation", () => {
  it("requires explicit consent attestation", () => {
    const base = {
      bountyId: "6f1c2b8e-3d4a-4f5b-9c6d-7e8f9a0b1c2d", fullName: "Ada L", email: "ada@x.io", currentTitle: "Engineer",
      location: "Berlin", yearsExperience: 8, relationship: "worked_together",
      pitch: "Worked with Ada for three years on a high-throughput ledger; she led the migration.",
    };
    expect(candidateSubmissionSchema.safeParse(base).success).toBe(false);
    expect(candidateSubmissionSchema.safeParse({ ...base, consentAttested: true }).success).toBe(true);
  });
  it("rejects inverted salary ranges", () => {
    const r = bountyDraftSchema.safeParse({
      title: "Staff Engineer", sector: "ai", seniority: "staff", workMode: "remote",
      summary: "Own the inference platform end to end.", description: "x".repeat(60),
      mustHave: ["Rust"], bountyAmount: 20_000, salaryMin: 200_000, salaryMax: 150_000,
    });
    expect(r.success).toBe(false);
  });
});
