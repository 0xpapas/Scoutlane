import { describe, expect, it } from "vitest";
import {
  domainFromEmail, isExcludedAccount, normalizeDomain, normalizeEmail, normalizeLinkedIn,
  prospectIdentifiers, resolveAttribution,
} from "./attribution";
import { canApproveAnother, capacity } from "./campaign";
import { canTransition, nextDealStages, nextStatuses, requiresNote } from "./introduction-status";
import { computeSplit, formatBps, formatMoney } from "./money";

describe("money", () => {
  it("splits the illustrative $750 meeting: $150 platform, $600 Scout", () => {
    expect(computeSplit(75_000)).toEqual({ grossCents: 75_000, platformFeeCents: 15_000, scoutRewardCents: 60_000 });
  });
  it("applies a minimum fee and rejects bad input", () => {
    expect(computeSplit(10_000, { platformFeeBps: 1000, minPlatformFeeCents: 5_000 }).platformFeeCents).toBe(5_000);
    expect(() => computeSplit(1.5)).toThrow();
    expect(() => computeSplit(1_000, { platformFeeBps: 0, minPlatformFeeCents: 5_000 })).toThrow();
  });
  it("formats", () => {
    expect(formatMoney(60_000)).toBe("$600");
    expect(formatBps(2000)).toBe("20%");
  });
});

describe("lifecycle", () => {
  it("Scouts cannot approve or verify their own introductions", () => {
    expect(canTransition("proposed", "approved", "scout")).toBe(false);
    expect(canTransition("meeting_completed", "qualification_verified", "company")).toBe(false);
    expect(canTransition("meeting_completed", "qualification_verified", "admin")).toBe(true);
  });
  it("only the prospect (system) moves an approved introduction to confirmed", () => {
    expect(nextStatuses("approved", "system")).toEqual(["consent_confirmed", "withdrawn"]);
    expect(canTransition("approved", "consent_confirmed", "company")).toBe(false);
  });
  it("paid rewards are final", () => {
    for (const a of ["company", "scout", "admin", "system"] as const) expect(nextStatuses("reward_paid", a)).toEqual([]);
  });
  it("requires reasons for negative outcomes", () => {
    expect(requiresNote("rejected")).toBe(true);
    expect(requiresNote("meeting_completed")).toBe(false);
  });
  it("deal stages only open after a meeting", () => {
    expect(nextDealStages("meeting_scheduled", "none", "company")).toEqual([]);
    expect(nextDealStages("meeting_completed", "none", "company")).toEqual(["opportunity_created"]);
    expect(nextDealStages("reward_paid", "opportunity_created", "scout")).toEqual([]);
  });
});

describe("campaign capacity", () => {
  const c = { meetingBountyCents: 75_000, budgetCents: 300_000, maxIntroductions: 10 };
  it("is limited by whichever runs out first: budget or cap", () => {
    expect(capacity(c, ["approved", "proposed", "rejected"]).remainingSlots).toBe(3);
    expect(canApproveAnother(c, ["approved", "approved", "reward_paid", "disputed"])).toBe(false);
    expect(capacity({ ...c, maxIntroductions: 1 }, []).remainingSlots).toBe(1);
  });
});

describe("attribution", () => {
  it("normalises identifiers", () => {
    expect(normalizeEmail(" Dana@Example.COM ")).toBe("dana@example.com");
    expect(normalizeLinkedIn("https://www.linkedin.com/in/Dana-K/")).toBe("linkedin:dana-k");
    expect(normalizeDomain("https://www.Acme.com/about")).toBe("acme.com");
    expect(domainFromEmail("x@Sub.Acme.com")).toBe("sub.acme.com");
    expect(prospectIdentifiers({ email: "a@b.co", phone: "+1 (415) 555-0100" }).map((i) => i.kind)).toEqual(["email", "phone"]);
  });

  it("earliest live claim at the same company wins", () => {
    const now = new Date("2026-12-11");
    const prior = [
      { id: "i1", scoutId: "s1", orgId: "o1", identifiers: ["dana@x.co"], proposedAt: new Date("2026-10-01"), ownershipExpiresAt: new Date("2027-04-01"), status: "proposed" },
      { id: "i0", scoutId: "s3", orgId: "o1", identifiers: ["dana@x.co"], proposedAt: new Date("2026-01-01"), ownershipExpiresAt: new Date("2026-07-01"), status: "proposed" },
    ];
    expect(resolveAttribution({ scoutId: "s2", orgId: "o1", identifiers: ["dana@x.co"] }, prior, now)).toMatchObject({ kind: "duplicate", priorId: "i1" });
    expect(resolveAttribution({ scoutId: "s1", orgId: "o1", identifiers: ["dana@x.co"] }, prior, now)).toMatchObject({ kind: "own_reintroduction" });
    expect(resolveAttribution({ scoutId: "s2", orgId: "o2", identifiers: ["dana@x.co"] }, prior, now)).toEqual({ kind: "clear" });
  });

  it("matches excluded accounts including subdomains", () => {
    expect(isExcludedAccount("eu.acme.com", ["acme.com"])).toBe(true);
    expect(isExcludedAccount("notacme.com", ["acme.com"])).toBe(false);
    expect(isExcludedAccount(null, ["acme.com"])).toBe(false);
  });
});
