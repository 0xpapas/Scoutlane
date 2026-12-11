/**
 * Candidate attribution. A scout "owns" a candidate at an employer for the
 * bounty's ownership window from first submission. Ownership is checked on
 * hashed identifiers so one scout never sees another scout's candidate data.
 */

export type IdentifierKind = "email" | "linkedin" | "phone" | "github";

export function normalizeEmail(raw: string): string | null {
  const v = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}

/** Reduces any LinkedIn profile URL to `linkedin:<slug>`. */
export function normalizeLinkedIn(raw: string): string | null {
  const m = raw.trim().match(/linkedin\.com\/in\/([A-Za-z0-9\-_%]+)/i);
  return m ? `linkedin:${decodeURIComponent(m[1]).toLowerCase().replace(/\/$/, "")}` : null;
}

export function normalizeGitHub(raw: string): string | null {
  const m = raw.trim().match(/github\.com\/([A-Za-z0-9-]{1,39})\/?$/i);
  return m ? `github:${m[1].toLowerCase()}` : null;
}

/** Digits only, keeping a leading country code; rejects implausibly short numbers. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? `phone:${digits}` : null;
}

export function candidateIdentifiers(input: {
  email?: string | null;
  linkedinUrl?: string | null;
  phone?: string | null;
  githubUrl?: string | null;
}): { kind: IdentifierKind; value: string }[] {
  const out: { kind: IdentifierKind; value: string }[] = [];
  const email = input.email ? normalizeEmail(input.email) : null;
  if (email) out.push({ kind: "email", value: email });
  const li = input.linkedinUrl ? normalizeLinkedIn(input.linkedinUrl) : null;
  if (li) out.push({ kind: "linkedin", value: li });
  const ph = input.phone ? normalizePhone(input.phone) : null;
  if (ph) out.push({ kind: "phone", value: ph });
  const gh = input.githubUrl ? normalizeGitHub(input.githubUrl) : null;
  if (gh) out.push({ kind: "github", value: gh });
  return out;
}

export interface PriorSubmission {
  id: string;
  scoutId: string;
  orgId: string;
  identifiers: string[];
  submittedAt: Date;
  ownershipExpiresAt: Date;
  status: string;
}

export type AttributionResult =
  | { kind: "clear" }
  | { kind: "own_resubmission"; priorId: string }
  | { kind: "duplicate"; priorId: string; ownedUntil: Date };

/**
 * Decides attribution for a new submission. Earliest active, unexpired claim
 * at the same employer wins. Must match `prepare_new_submission()` in SQL.
 */
export function resolveAttribution(
  candidate: { scoutId: string; orgId: string; identifiers: string[] },
  prior: PriorSubmission[],
  now: Date = new Date(),
): AttributionResult {
  const ids = new Set(candidate.identifiers);
  const live = prior
    .filter(
      (p) =>
        p.orgId === candidate.orgId &&
        p.status !== "withdrawn" &&
        p.ownershipExpiresAt > now &&
        p.identifiers.some((i) => ids.has(i)),
    )
    .sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime());
  const first = live[0];
  if (!first) return { kind: "clear" };
  if (first.scoutId === candidate.scoutId) return { kind: "own_resubmission", priorId: first.id };
  return { kind: "duplicate", priorId: first.id, ownedUntil: first.ownershipExpiresAt };
}

export function ownershipExpiry(submittedAt: Date, windowDays: number): Date {
  return new Date(submittedAt.getTime() + windowDays * 86_400_000);
}
