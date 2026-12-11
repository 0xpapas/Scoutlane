/** All money is integer cents. Never use floating point for amounts. */

export interface FeeSchedule {
  /** Basis points: 2000 = 20%. */
  platformFeeBps: number;
  minPlatformFeeCents: number;
}

export interface RewardSplit {
  /** What the company pays for the event (a qualified meeting or a closed deal). */
  grossCents: number;
  platformFeeCents: number;
  scoutRewardCents: number;
}

export const DEFAULT_FEE_SCHEDULE: FeeSchedule = { platformFeeBps: 2000, minPlatformFeeCents: 0 };

/**
 * Splits what a company pays into the platform fee and the Scout's reward.
 * $750 at 20% → $150 fee, $600 to the Scout. Must match `split_fee()` in SQL.
 */
export function computeSplit(grossCents: number, fee: FeeSchedule = DEFAULT_FEE_SCHEDULE): RewardSplit {
  if (!Number.isInteger(grossCents) || grossCents <= 0) {
    throw new RangeError("amount must be a positive whole number of cents");
  }
  if (!Number.isInteger(fee.platformFeeBps) || fee.platformFeeBps < 0 || fee.platformFeeBps > 10_000) {
    throw new RangeError("platform fee must be between 0 and 10000 basis points");
  }
  const proportional = Math.floor((grossCents * fee.platformFeeBps) / 10_000);
  const platformFeeCents = Math.max(fee.minPlatformFeeCents, proportional);
  if (platformFeeCents > grossCents) {
    throw new RangeError("amount is below the minimum platform fee");
  }
  return { grossCents, platformFeeCents, scoutRewardCents: grossCents - platformFeeCents };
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

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
}
