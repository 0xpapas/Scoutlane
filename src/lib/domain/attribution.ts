/**
 * Introduction attribution and eligibility.
 *
 * - A Scout "owns" a prospect at a company for the campaign's ownership window
 *   from first introduction. Ownership is checked on hashed identifiers, so one
 *   Scout never sees another Scout's prospect data.
 * - Companies can exclude existing customers and open opportunities by domain.
 *   Scouts never see that list; matches are flagged for the company.
 */

export type IdentifierKind = "email" | "linkedin" | "phone";

export function normalizeEmail(raw: string): string | null {
  const v = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}

/** Reduces any LinkedIn profile URL to `linkedin:<slug>`. */
export function normalizeLinkedIn(raw: string): string | null {
  const m = raw.trim().match(/linkedin\.com\/in\/([A-Za-z0-9\-_%]+)/i);
  return m ? `linkedin:${decodeURIComponent(m[1]).toLowerCase().replace(/\/$/, "")}` : null;
}

/** Digits only, keeping a leading country code; rejects implausibly short numbers. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? `phone:${digits}` : null;
}

/**
 * "https://www.Acme-Insurance.com/about" → "acme-insurance.com". Must match
 * `normalize_domain()` in SQL.
 */
export function normalizeDomain(raw: string): string | null {
  let v = raw.trim().toLowerCase();
  if (!v) return null;
  v = v.replace(/^[a-z]+:\/\//, "").replace(/^www\./, "");
  v = v.split(/[/?#:]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v) ? v : null;
}

/** The company domain from a work email, if it looks like one. */
export function domainFromEmail(email: string): string | null {
  const e = normalizeEmail(email);
  return e ? normalizeDomain(e.split("@")[1]) : null;
}

export function prospectIdentifiers(input: {
  email?: string | null;
  linkedinUrl?: string | null;
  phone?: string | null;
}): { kind: IdentifierKind; value: string }[] {
  const out: { kind: IdentifierKind; value: string }[] = [];
  const email = input.email ? normalizeEmail(input.email) : null;
  if (email) out.push({ kind: "email", value: email });
  const li = input.linkedinUrl ? normalizeLinkedIn(input.linkedinUrl) : null;
  if (li) out.push({ kind: "linkedin", value: li });
  const ph = input.phone ? normalizePhone(input.phone) : null;
  if (ph) out.push({ kind: "phone", value: ph });
  return out;
}

export interface PriorIntroduction {
  id: string;
  scoutId: string;
  orgId: string;
  identifiers: string[];
  proposedAt: Date;
  ownershipExpiresAt: Date;
  status: string;
}

export type AttributionResult =
  | { kind: "clear" }
  | { kind: "own_reintroduction"; priorId: string }
  | { kind: "duplicate"; priorId: string; ownedUntil: Date };

/** Statuses that release a claim on the prospect. */
const RELEASED = new Set(["withdrawn", "duplicate"]);

/**
 * Earliest live, unexpired claim on the same person at the same company wins.
 * Must match `prepare_new_introduction()` in SQL.
 */
export function resolveAttribution(
  intro: { scoutId: string; orgId: string; identifiers: string[] },
  prior: PriorIntroduction[],
  now: Date = new Date(),
): AttributionResult {
  const ids = new Set(intro.identifiers);
  const live = prior
    .filter(
      (p) =>
        p.orgId === intro.orgId &&
        !RELEASED.has(p.status) &&
        p.ownershipExpiresAt > now &&
        p.identifiers.some((i) => ids.has(i)),
    )
    .sort((a, b) => a.proposedAt.getTime() - b.proposedAt.getTime());
  const first = live[0];
  if (!first) return { kind: "clear" };
  if (first.scoutId === intro.scoutId) return { kind: "own_reintroduction", priorId: first.id };
  return { kind: "duplicate", priorId: first.id, ownedUntil: first.ownershipExpiresAt };
}

/** True when the prospect's company is on the company's private exclusion list. */
export function isExcludedAccount(prospectDomain: string | null, exclusions: string[]): boolean {
  if (!prospectDomain) return false;
  const d = normalizeDomain(prospectDomain);
  if (!d) return false;
  return exclusions.some((x) => {
    const e = normalizeDomain(x);
    return e !== null && (d === e || d.endsWith(`.${e}`));
  });
}

export function ownershipExpiry(proposedAt: Date, windowDays: number): Date {
  return new Date(proposedAt.getTime() + windowDays * 86_400_000);
}
