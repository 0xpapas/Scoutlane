/**
 * Brand configuration. "Scoutlane" is a working name: change it here and the
 * whole app follows. Colours live in src/app/globals.css (the --accent tokens).
 */
export const brand = {
  name: "Scoutlane",
  tagline: "Your network is your advantage.",
  description:
    "A performance-based marketplace where companies reward trusted professionals for genuine, qualified business introductions.",
  /** Shown in the footer and legal pages until the company is incorporated under its final name. */
  legalName: "Scoutlane (working name)",
  supportEmail: "support@scoutlane.example",
  /** Members who introduce prospects. */
  scoutTerm: "Scout",
  scoutTermPlural: "Scouts",
  /** What a public campaign listing is called on the marketplace. */
  listingTerm: "bounty",
  listingTermPlural: "bounties",
} as const;

/** Lowercase wordmark with a full stop, e.g. "scoutlane." */
export const wordmark = `${brand.name.toLowerCase()}.`;
