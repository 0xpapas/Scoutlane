/** All money is integer cents. Never use floating point for amounts. */

export interface FeeSchedule {
  /** Basis points: 2500 = 25%. */
  platformFeeBps: number;
  minPlatformFeeCents: number;
}

export interface BountySplit {
  bountyCents: number;
  platformFeeCents: number;
  scoutRewardCents: number;
}

export const DEFAULT_FEE_SCHEDULE: FeeSchedule = { platformFeeBps: 2500, minPlatformFeeCents: 100_000 };

/**
 * Splits an employer's bounty into the platform fee and the scout reward.
 * Must match `prepare_new_bounty()` in the database migration.
 */
export function computeSplit(bountyCents: number, fee: FeeSchedule = DEFAULT_FEE_SCHEDULE): BountySplit {
  if (!Number.isInteger(bountyCents) || bountyCents <= 0) {
    throw new RangeError("bounty must be a positive whole number of cents");
  }
  if (!Number.isInteger(fee.platformFeeBps) || fee.platformFeeBps < 0 || fee.platformFeeBps > 10_000) {
    throw new RangeError("platform fee must be between 0 and 10000 basis points");
  }
  const proportional = Math.floor((bountyCents * fee.platformFeeBps) / 10_000);
  const platformFeeCents = Math.max(fee.minPlatformFeeCents, proportional);
  if (platformFeeCents > bountyCents) {
    throw new RangeError("bounty is below the minimum platform fee");
  }
  return { bountyCents, platformFeeCents, scoutRewardCents: bountyCents - platformFeeCents };
}

export function formatMoney(cents: number, currency = "USD", opts: { compact?: boolean } = {}): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: opts.compact || cents % 100 === 0 ? 0 : 2,
    notation: opts.compact ? "compact" : "standard",
  }).format(cents / 100);
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}
