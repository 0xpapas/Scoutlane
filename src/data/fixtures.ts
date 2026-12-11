/**
 * FICTIONAL development data. Every company, person, email and domain here is
 * invented (all domains end in .example). Shapes mirror the database rows,
 * camelCased, so the swap to Supabase in src/server/queries.ts is mechanical.
 *
 * Never import this file from a page: pages read through src/server/queries.ts.
 */
import type { CampaignStatus } from "@/lib/domain/campaign";
import type { CompanySize, Industry, Persona, Region, Relationship } from "@/lib/domain/industries";
import {
  canTransition, type Actor, type DealStage, type IntroductionStatus,
} from "@/lib/domain/introduction-status";
import { computeSplit, DEFAULT_FEE_SCHEDULE } from "@/lib/domain/money";
import { brand } from "@/config/brand";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected" | "suspended";
export type OrgRole = "owner" | "admin" | "seller" | "viewer";

export interface Organization {
  id: string;
  slug: string;
  name: string;
  industry: Industry;
  companySize: CompanySize;
  headquarters: string;
  website: string;
  description: string;
  productOverview: string;
  verification: VerificationStatus;
  createdAt: string;
}

export interface Member {
  id: string;
  orgId: string;
  name: string;
  email: string;
  title: string;
  role: OrgRole;
  joinedAt: string;
  pending?: boolean;
}

export interface Experience { company: string; title: string; start: number; end: number | null }

export interface Scout {
  id: string;
  handle: string;
  name: string;
  headline: string;
  location: string;
  bio: string;
  networkIndustries: Industry[];
  networkPersonas: Persona[];
  networkRegions: Region[];
  expertise: string[];
  experience: Experience[];
  verification: VerificationStatus;
  reputation: number;
  joinedAt: string;
}

export interface TargetAccount { name: string; domain: string }

export interface Campaign {
  id: string;
  orgId: string;
  title: string;
  summary: string;
  productOverview: string;
  campaignType: "icp" | "account_list";
  targetIndustries: Industry[];
  targetCompanySizes: CompanySize[];
  targetRegions: Region[];
  targetPersonas: Persona[];
  targetTitles: string[];
  targetAccounts: TargetAccount[];
  qualificationCriteria: string[];
  disqualificationCriteria: string[];
  meetingBountyCents: number;
  dealBonusCents: number | null;
  platformFeeBps: number;
  meetingFeeCents: number;
  scoutMeetingRewardCents: number;
  dealFeeCents: number | null;
  scoutDealRewardCents: number | null;
  maxIntroductions: number;
  budgetCents: number;
  ownershipWindowDays: number;
  maxActivePerScout: number;
  status: CampaignStatus;
  reviewNote?: string;
  publishedAt: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface Prospect {
  id: string;
  scoutId: string;
  fullName: string;
  email: string;
  phone?: string;
  linkedinUrl?: string;
  title: string;
  companyName: string;
  companyDomain: string;
  companySize: CompanySize;
  industry: Industry;
}

export interface HistoryEvent {
  at: string;
  actor: Actor;
  track: "status" | "deal";
  from: string | null;
  to: string;
  note?: string;
}

export type ConsentState = "none" | "requested" | "granted" | "declined";

export interface Introduction {
  id: string;
  campaignId: string;
  orgId: string;
  scoutId: string;
  prospectId: string;
  status: IntroductionStatus;
  dealStage: DealStage;
  consent: ConsentState;
  prospectTitle: string;
  prospectCompany: string;
  prospectCompanyDomain: string;
  prospectCompanySize: CompanySize;
  prospectIndustry: Industry;
  relationship: Relationship;
  relationshipYears: number;
  relationshipContext: string;
  relevanceNote: string;
  hasConflict: boolean;
  conflictDetails?: string;
  ownershipExpiresAt: string;
  duplicateOf?: string;
  exclusionMatch: boolean;
  rejectionReason?: string;
  meetingAt?: string;
  proposedAt: string;
  updatedAt: string;
  history: HistoryEvent[];
}

export interface LedgerLine {
  id: string;
  introductionId: string;
  orgId: string;
  scoutId: string | null;
  kind: "meeting" | "deal_bonus";
  account: "company_payable" | "scout_payable" | "platform_revenue";
  amountCents: number;
  status: "pending" | "approved" | "paid" | "void";
  memo: string;
  createdAt: string;
}

export interface Exclusion { orgId: string; domain: string; kind: "customer" | "open_opportunity" | "do_not_contact"; note?: string }

export interface Dispute {
  id: string;
  introductionId?: string;
  raisedBy: string;
  kind: "attribution" | "duplicate" | "qualification" | "no_show" | "payment" | "conduct" | "fraud" | "other";
  status: "open" | "under_review" | "resolved" | "dismissed";
  description: string;
  createdAt: string;
}

export interface RiskFlag {
  id: string;
  entity: "introduction" | "scout" | "organization" | "campaign";
  entityId: string;
  reason: string;
  severity: "low" | "medium" | "high";
  status: "open" | "reviewed" | "dismissed";
  createdAt: string;
}

export interface AuditEntry { id: string; at: string; actor: string; action: string; entity: string; detail?: string }

export interface Notification {
  id: string;
  audience: "scout" | "company";
  at: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
}

// -----------------------------------------------------------------------------
// Clock and demo identities
// -----------------------------------------------------------------------------
export const NOW = "2026-12-11T15:00:00Z";
export const daysAgo = (n: number) => new Date(Date.parse(NOW) - n * 86_400_000).toISOString();
export const daysAhead = (n: number) => new Date(Date.parse(NOW) + n * 86_400_000).toISOString();

/** Until sign-in exists, each dashboard acts as one fictional person. */
export const DEMO = {
  scoutId: "s-mara",
  orgId: "org-cadence",
  companyUserName: "Jordan Ellis",
  adminName: `${brand.name} Ops`,
} as const;

// -----------------------------------------------------------------------------
// Companies
// -----------------------------------------------------------------------------
export const organizations: Organization[] = [
  {
    id: "org-cadence", slug: "cadence-voice", name: "Cadence Voice", industry: "software", companySize: "201-500",
    headquarters: "Boston, MA", website: "https://cadencevoice.example", verification: "verified", createdAt: daysAgo(120),
    description: "Cadence Voice builds AI voice agents that resolve routine customer calls end to end for regulated, high-volume contact centers.",
    productOverview: "Cadence answers and resolves tier-1 calls (billing questions, claim status, address changes) in natural voice, hands off to humans with full context, and is deployed on-premise or in a private cloud for insurers, health plans and banks. Typical customers automate 35–55% of inbound volume within two quarters.",
  },
  {
    id: "org-ledgerline", slug: "ledgerline", name: "Ledgerline", industry: "financial_services", companySize: "51-200",
    headquarters: "New York, NY", website: "https://ledgerline.example", verification: "verified", createdAt: daysAgo(95),
    description: "Treasury automation for mid-market finance teams: cash positioning, forecasting and bank connectivity in one workspace.",
    productOverview: "Ledgerline connects to a company's banks and ERP, builds a daily cash position automatically and produces 13-week forecasts finance leaders actually trust. Replaces spreadsheets for teams with 5–40 bank accounts.",
  },
  {
    id: "org-sentinel", slug: "sentinel-ridge", name: "Sentinel Ridge", industry: "software", companySize: "201-500",
    headquarters: "Austin, TX", website: "https://sentinelridge.example", verification: "verified", createdAt: daysAgo(80),
    description: "Medical-device and clinical-network security monitoring for hospital systems.",
    productOverview: "Sentinel Ridge passively discovers every connected medical device on a hospital network, maps it to known vulnerabilities and flags risky behaviour without touching patient care. Built for CISOs and biomedical engineering teams.",
  },
  {
    id: "org-freightwise", slug: "freightwise", name: "Freightwise", industry: "logistics", companySize: "51-200",
    headquarters: "Columbus, OH", website: "https://freightwise.example", verification: "verified", createdAt: daysAgo(60),
    description: "Freight-spend intelligence for shippers moving more than $20M a year in freight.",
    productOverview: "Freightwise audits every freight invoice, benchmarks lanes against market rates and recommends carrier mix changes. Customers typically recover 3–6% of annual freight spend.",
  },
  {
    id: "org-atlas", slug: "atlas-field", name: "Atlas Field Systems", industry: "software", companySize: "501-1000",
    headquarters: "Denver, CO", website: "https://atlasfield.example", verification: "verified", createdAt: daysAgo(150),
    description: "Field-service scheduling and crew management for utilities and network operators.",
    productOverview: "Atlas plans and dispatches field crews across outage, maintenance and install work, optimising routes and compliance in one system. Used by regional utilities and fibre network operators.",
  },
  {
    id: "org-meridian", slug: "meridian-procure", name: "Meridian Procure", industry: "software", companySize: "51-200",
    headquarters: "Chicago, IL", website: "https://meridianprocure.example", verification: "pending", createdAt: daysAgo(4),
    description: "Procurement intake and approvals for regulated industries.",
    productOverview: "One front door for every purchase request, with policy checks and audit trails built in.",
  },
];

export const members: Member[] = [
  { id: "m-1", orgId: "org-cadence", name: "Jordan Ellis", email: "jordan@cadencevoice.example", title: "Head of Partnerships", role: "owner", joinedAt: daysAgo(120) },
  { id: "m-2", orgId: "org-cadence", name: "Riya Shah", email: "riya@cadencevoice.example", title: "Enterprise Account Executive", role: "seller", joinedAt: daysAgo(90) },
  { id: "m-3", orgId: "org-cadence", name: "Marcus Lind", email: "marcus@cadencevoice.example", title: "VP Sales", role: "admin", joinedAt: daysAgo(110) },
  { id: "m-4", orgId: "org-cadence", name: "Theo Park", email: "theo@cadencevoice.example", title: "Revenue Operations", role: "viewer", joinedAt: daysAgo(14) },
  { id: "m-5", orgId: "org-cadence", name: "", email: "nadia@cadencevoice.example", title: "", role: "seller", joinedAt: daysAgo(2), pending: true },
];

export const exclusions: Exclusion[] = [
  { orgId: "org-cadence", domain: "summitlife.example", kind: "customer", note: "Customer since 2025" },
  { orgId: "org-cadence", domain: "harborviewbank.example", kind: "open_opportunity", note: "Stage 3 opportunity, owner Riya" },
  { orgId: "org-cadence", domain: "keystone-health.example", kind: "customer" },
  { orgId: "org-cadence", domain: "northgate-mutual.example", kind: "do_not_contact", note: "Legal request" },
];

// -----------------------------------------------------------------------------
// Scouts
// -----------------------------------------------------------------------------
export const scouts: Scout[] = [
  {
    id: "s-mara", handle: "mara_okafor", name: "Mara Okafor", verification: "verified", reputation: 412, joinedAt: daysAgo(110),
    headline: "Former VP Customer Operations, insurance and health plans",
    location: "Hartford, CT",
    bio: "Twenty years running large contact centers for carriers and health plans. Now an independent advisor on service operations. I only introduce people I've worked with and who have a live problem the company can solve.",
    networkIndustries: ["insurance", "healthcare", "financial_services"], networkPersonas: ["c_suite", "vp", "director"],
    networkRegions: ["north_america"], expertise: ["Contact center operations", "Claims", "Workforce management", "CX transformation"],
    experience: [
      { company: "Independent advisor", title: "Service operations advisor", start: 2023, end: null },
      { company: "Granite Shield Insurance", title: "VP Customer Operations", start: 2015, end: 2023 },
      { company: "Lakeview Health Plan", title: "Director, Member Services", start: 2009, end: 2015 },
    ],
  },
  {
    id: "s-daniel", handle: "daniel_reyes", name: "Daniel Reyes", verification: "verified", reputation: 286, joinedAt: daysAgo(70),
    headline: "Fractional CFO for manufacturing and software companies",
    location: "Charlotte, NC",
    bio: "I run finance for three companies part-time and spent a decade in corporate treasury. My network is CFOs and controllers at $50M–$500M companies.",
    networkIndustries: ["manufacturing", "software", "financial_services"], networkPersonas: ["c_suite", "director"],
    networkRegions: ["north_america"], expertise: ["Treasury", "FP&A", "Fundraising"],
    experience: [
      { company: "Reyes Advisory", title: "Fractional CFO", start: 2020, end: null },
      { company: "Ostrander Manufacturing", title: "Treasurer", start: 2012, end: 2020 },
    ],
  },
  {
    id: "s-priya", handle: "priya_raman", name: "Priya Raman", verification: "verified", reputation: 355, joinedAt: daysAgo(85),
    headline: "Former hospital-system CISO; security advisor",
    location: "Minneapolis, MN",
    bio: "Fifteen years in healthcare security, the last six as CISO of a 12-hospital system. I advise security leaders and sit on two advisory boards.",
    networkIndustries: ["healthcare", "insurance", "financial_services"], networkPersonas: ["c_suite", "vp", "director"],
    networkRegions: ["north_america"], expertise: ["Healthcare security", "Medical devices", "Risk & compliance"],
    experience: [
      { company: "Independent", title: "Security advisor", start: 2024, end: null },
      { company: "North Prairie Health", title: "Chief Information Security Officer", start: 2018, end: 2024 },
    ],
  },
  {
    id: "s-tomasz", handle: "tomasz_w", name: "Tomasz Wierzbicki", verification: "verified", reputation: 198, joinedAt: daysAgo(50),
    headline: "Supply-chain consultant, retail and consumer goods",
    location: "Chicago, IL",
    bio: "I help shippers redesign their transport networks. I know the logistics leaders at most large Midwest retailers and manufacturers.",
    networkIndustries: ["logistics", "retail", "manufacturing"], networkPersonas: ["vp", "director"],
    networkRegions: ["north_america", "europe"], expertise: ["Transportation", "Procurement", "Network design"],
    experience: [{ company: "Wierzbicki & Partners", title: "Principal", start: 2017, end: null }],
  },
  {
    id: "s-hannah", handle: "hannah_cole", name: "Hannah Cole", verification: "verified", reputation: 240, joinedAt: daysAgo(64),
    headline: "Former sales director, telecom and media",
    location: "Atlanta, GA",
    bio: "Fourteen years selling into carriers and cable operators. I know the customer care and operations leaders across most US telcos.",
    networkIndustries: ["telecommunications", "media"], networkPersonas: ["vp", "director"],
    networkRegions: ["north_america"], expertise: ["Telecom", "Customer care", "Enterprise sales"],
    experience: [{ company: "Brightline Networks", title: "Sales Director, Carrier Accounts", start: 2012, end: 2025 }],
  },
  {
    id: "s-kenji", handle: "kenji_mori", name: "Kenji Mori", verification: "pending", reputation: 0, joinedAt: daysAgo(3),
    headline: "Utilities operations executive (retired)", location: "Portland, OR",
    bio: "Thirty years in utility operations.", networkIndustries: ["energy"], networkPersonas: ["c_suite", "vp"],
    networkRegions: ["north_america"], expertise: ["Grid operations"], experience: [{ company: "Cascade Power & Light", title: "SVP Operations", start: 2001, end: 2025 }],
  },
  {
    id: "s-ana", handle: "ana_ortega", name: "Ana Lucía Ortega", verification: "pending", reputation: 0, joinedAt: daysAgo(1),
    headline: "Banking technology consultant", location: "Miami, FL",
    bio: "Core banking and payments consultant.", networkIndustries: ["financial_services"], networkPersonas: ["vp", "director"],
    networkRegions: ["north_america", "latam"], expertise: ["Core banking"], experience: [{ company: "Ortega Consulting", title: "Founder", start: 2019, end: null }],
  },
];

// -----------------------------------------------------------------------------
// Campaigns
// -----------------------------------------------------------------------------
export type CampaignSeed = Omit<Campaign,
  "platformFeeBps" | "meetingFeeCents" | "scoutMeetingRewardCents" | "dealFeeCents" | "scoutDealRewardCents" |
  "meetingBountyCents" | "dealBonusCents" | "budgetCents" | "ownershipWindowDays" | "maxActivePerScout" | "targetAccounts" |
  "disqualificationCriteria" | "targetPersonas"
> & {
  meeting: number; bonus?: number; budget: number; targetAccounts?: TargetAccount[];
  disqualificationCriteria?: string[]; targetPersonas?: Persona[];
};

/** Applies the platform fee to a campaign, as `prepare_new_campaign()` does in SQL. Amounts in dollars. */
export function priceCampaign(seed: CampaignSeed): Campaign {
  const { meeting, bonus, budget, ...rest } = seed;
  const m = computeSplit(meeting * 100, DEFAULT_FEE_SCHEDULE);
  const d = bonus ? computeSplit(bonus * 100, DEFAULT_FEE_SCHEDULE) : null;
  return {
    targetAccounts: [], disqualificationCriteria: [], targetPersonas: [],
    ...rest,
    meetingBountyCents: m.grossCents,
    dealBonusCents: d?.grossCents ?? null,
    platformFeeBps: DEFAULT_FEE_SCHEDULE.platformFeeBps,
    meetingFeeCents: m.platformFeeCents,
    scoutMeetingRewardCents: m.scoutRewardCents,
    dealFeeCents: d?.platformFeeCents ?? null,
    scoutDealRewardCents: d?.scoutRewardCents ?? null,
    budgetCents: budget * 100,
    ownershipWindowDays: 180,
    maxActivePerScout: 5,
  };
}

const cadenceProduct = organizations[0].productOverview;

export const campaigns: Campaign[] = [
  priceCampaign({
    id: "c-201", orgId: "org-cadence", status: "active", campaignType: "icp", createdAt: daysAgo(48), publishedAt: daysAgo(45), expiresAt: daysAhead(75),
    title: "Contact-center leaders at large insurers and health plans",
    summary: "Meet operations and CX leaders who own inbound call volume at insurers, health plans, banks and telcos with 500+ employees.",
    productOverview: cadenceProduct,
    targetIndustries: ["insurance", "healthcare", "financial_services", "telecommunications"],
    targetCompanySizes: ["501-1000", "1001-5000", "5001+"], targetRegions: ["north_america"], targetPersonas: ["c_suite", "vp", "director"],
    targetTitles: ["Chief Operating Officer", "VP of Customer Experience", "Head of Contact Center Operations", "Chief Technology Officer"],
    qualificationCriteria: [
      "Owns or directly influences contact-center technology decisions",
      "Organisation handles at least 500,000 inbound calls a year",
      "Open to a 30-minute discovery call in the next 60 days",
    ],
    disqualificationCriteria: ["Current Cadence customers or open opportunities", "Outsourced contact centers (BPOs)", "Companies under 500 employees"],
    meeting: 750, bonus: 5_000, budget: 30_000, maxIntroductions: 40,
  }),
  priceCampaign({
    id: "c-202", orgId: "org-cadence", status: "active", campaignType: "account_list", createdAt: daysAgo(30), publishedAt: daysAgo(28), expiresAt: daysAhead(60),
    title: "Customer care executives at six named telecom operators",
    summary: "Targeted campaign: we want conversations with the care and digital leaders at these six carriers.",
    productOverview: cadenceProduct,
    targetIndustries: ["telecommunications"], targetCompanySizes: ["1001-5000", "5001+"], targetRegions: ["north_america"], targetPersonas: ["vp", "director"],
    targetTitles: ["SVP Customer Care", "VP Digital Care", "Director of Care Operations"],
    targetAccounts: [
      { name: "Brightwave Mobile", domain: "brightwave.example" },
      { name: "Corvid Telecom", domain: "corvidtel.example" },
      { name: "Plainsnet Communications", domain: "plainsnet.example" },
      { name: "Tidewater Cable", domain: "tidewatercable.example" },
      { name: "Lumen Ridge Wireless", domain: "lumenridge.example" },
      { name: "Northstar Fiber", domain: "northstarfiber.example" },
    ],
    qualificationCriteria: ["Leads customer care or digital care for consumer or business lines", "Works at one of the listed operators"],
    meeting: 900, bonus: 3_000, budget: 9_000, maxIntroductions: 10,
  }),
  priceCampaign({
    id: "c-203", orgId: "org-ledgerline", status: "active", campaignType: "icp", createdAt: daysAgo(40), publishedAt: daysAgo(38), expiresAt: daysAhead(50),
    title: "CFOs and treasurers at mid-market manufacturers and software companies",
    summary: "Finance leaders still running cash positioning in spreadsheets across five or more bank accounts.",
    productOverview: organizations[1].productOverview,
    targetIndustries: ["manufacturing", "software", "retail"], targetCompanySizes: ["201-500", "501-1000", "1001-5000"], targetRegions: ["north_america"], targetPersonas: ["c_suite", "director"],
    targetTitles: ["Chief Financial Officer", "Treasurer", "VP Finance", "Corporate Controller"],
    qualificationCriteria: ["Five or more operating bank accounts", "Cash forecasting done manually today", "Annual revenue $50M–$1B"],
    disqualificationCriteria: ["Banks and credit unions", "Companies already using a treasury management system"],
    meeting: 1_000, bonus: 7_500, budget: 20_000, maxIntroductions: 20,
  }),
  priceCampaign({
    id: "c-204", orgId: "org-sentinel", status: "active", campaignType: "icp", createdAt: daysAgo(35), publishedAt: daysAgo(33), expiresAt: daysAhead(40),
    title: "Security leaders at hospital systems with 3+ hospitals",
    summary: "CISOs and directors of clinical engineering responsible for connected medical devices.",
    productOverview: organizations[2].productOverview,
    targetIndustries: ["healthcare"], targetCompanySizes: ["1001-5000", "5001+"], targetRegions: ["north_america"], targetPersonas: ["c_suite", "director"],
    targetTitles: ["Chief Information Security Officer", "Director of Clinical Engineering", "VP Information Security"],
    qualificationCriteria: ["Health system with three or more hospitals", "Responsible for medical-device or IoT security"],
    meeting: 1_200, bonus: 10_000, budget: 24_000, maxIntroductions: 20,
  }),
  priceCampaign({
    id: "c-205", orgId: "org-freightwise", status: "active", campaignType: "account_list", createdAt: daysAgo(22), publishedAt: daysAgo(20), expiresAt: daysAhead(70),
    title: "Transportation leaders at eight Midwest shippers",
    summary: "Heads of transportation and logistics at named retailers and manufacturers with heavy truckload spend.",
    productOverview: organizations[3].productOverview,
    targetIndustries: ["retail", "manufacturing"], targetCompanySizes: ["1001-5000", "5001+"], targetRegions: ["north_america"], targetPersonas: ["vp", "director"],
    targetTitles: ["VP Transportation", "Director of Logistics", "Head of Freight Procurement"],
    targetAccounts: [
      { name: "Prairie Home Goods", domain: "prairiehome.example" },
      { name: "Kessler Foods", domain: "kesslerfoods.example" },
      { name: "Ironvale Tools", domain: "ironvale.example" },
      { name: "Bluebird Outdoor", domain: "bluebirdoutdoor.example" },
      { name: "Marrow & Co. Furniture", domain: "marrowco.example" },
      { name: "Hartwell Paper", domain: "hartwellpaper.example" },
      { name: "Oakline Beverage", domain: "oakline.example" },
      { name: "Sable Appliances", domain: "sableappliances.example" },
    ],
    qualificationCriteria: ["Owns carrier selection or freight budget", "Annual freight spend above $20M"],
    meeting: 600, budget: 6_000, maxIntroductions: 10,
  }),
  priceCampaign({
    id: "c-206", orgId: "org-atlas", status: "active", campaignType: "icp", createdAt: daysAgo(18), publishedAt: daysAgo(16), expiresAt: daysAhead(90),
    title: "Operations executives at regional utilities and fibre operators",
    summary: "Leaders who run field crews for outage response, maintenance or installs.",
    productOverview: organizations[4].productOverview,
    targetIndustries: ["energy", "telecommunications"], targetCompanySizes: ["501-1000", "1001-5000"], targetRegions: ["north_america"], targetPersonas: ["vp", "director"],
    targetTitles: ["VP Field Operations", "Director of Dispatch", "Chief Operating Officer"],
    qualificationCriteria: ["Manages 150+ field technicians", "Replacing or evaluating scheduling software in the next 12 months"],
    meeting: 500, bonus: 2_500, budget: 7_500, maxIntroductions: 15,
  }),
  priceCampaign({
    id: "c-207", orgId: "org-ledgerline", status: "paused", campaignType: "icp", createdAt: daysAgo(70), publishedAt: daysAgo(68), expiresAt: daysAhead(10),
    title: "Controllers at venture-backed software companies",
    summary: "Paused while the team works through current meetings.",
    productOverview: organizations[1].productOverview,
    targetIndustries: ["software"], targetCompanySizes: ["51-200", "201-500"], targetRegions: ["north_america"],
    targetTitles: ["Controller", "VP Finance"], qualificationCriteria: ["Series B or later"],
    meeting: 500, budget: 5_000, maxIntroductions: 10,
  }),
  priceCampaign({
    id: "c-208", orgId: "org-meridian", status: "pending_review", campaignType: "icp", createdAt: daysAgo(2), publishedAt: null, expiresAt: daysAhead(90),
    title: "Procurement leaders at regional banks and credit unions",
    summary: "Heads of procurement and vendor management at institutions with $5B+ in assets.",
    productOverview: organizations[5].productOverview,
    targetIndustries: ["financial_services"], targetCompanySizes: ["501-1000", "1001-5000"], targetRegions: ["north_america"],
    targetTitles: ["Head of Procurement", "VP Vendor Management"], qualificationCriteria: ["Owns third-party risk or procurement intake"],
    meeting: 800, budget: 8_000, maxIntroductions: 10,
  }),
  priceCampaign({
    id: "c-209", orgId: "org-cadence", status: "draft", campaignType: "icp", createdAt: daysAgo(1), publishedAt: null, expiresAt: daysAhead(120),
    title: "Member services leaders at credit unions",
    summary: "Draft — expanding into credit unions with 100k+ members.",
    productOverview: cadenceProduct,
    targetIndustries: ["financial_services"], targetCompanySizes: ["201-500", "501-1000"], targetRegions: ["north_america"],
    targetTitles: ["VP Member Services", "Chief Operating Officer"], qualificationCriteria: ["100,000+ members"],
    meeting: 600, budget: 6_000, maxIntroductions: 10,
  }),
];

// -----------------------------------------------------------------------------
// Prospects (personal data — visible to companies only after consent)
// -----------------------------------------------------------------------------
type P = Omit<Prospect, "id" | "scoutId">;
const prospectSeeds: [string, string, P][] = [
  ["p-1", "s-mara", { fullName: "Elena Vasquez", email: "elena.vasquez@harborline.example", title: "VP Customer Experience", companyName: "Harborline Mutual", companyDomain: "harborline.example", companySize: "1001-5000", industry: "insurance", linkedinUrl: "https://www.linkedin.com/in/elena-vasquez-example" }],
  ["p-2", "s-mara", { fullName: "Robert Haines", email: "rhaines@pinecresthealth.example", title: "Chief Operating Officer", companyName: "Pinecrest Health Plan", companyDomain: "pinecresthealth.example", companySize: "1001-5000", industry: "healthcare" }],
  ["p-3", "s-mara", { fullName: "Grace Liu", email: "grace.liu@granitestate.example", title: "Head of Contact Center Operations", companyName: "Granite State Insurance", companyDomain: "granitestate.example", companySize: "5001+", industry: "insurance" }],
  ["p-4", "s-mara", { fullName: "Samuel Osei", email: "samuel.osei@brightwave.example", title: "VP Digital Care", companyName: "Brightwave Mobile", companyDomain: "brightwave.example", companySize: "5001+", industry: "telecommunications" }],
  ["p-5", "s-mara", { fullName: "Linda Moreau", email: "lmoreau@ostrander.example", title: "Chief Financial Officer", companyName: "Ostrander Manufacturing", companyDomain: "ostrander.example", companySize: "501-1000", industry: "manufacturing" }],
  ["p-6", "s-mara", { fullName: "Peter Novak", email: "pnovak@bayside-dental.example", title: "Director of Operations", companyName: "Bayside Dental Group", companyDomain: "bayside-dental.example", companySize: "201-500", industry: "healthcare" }],
  ["p-7", "s-hannah", { fullName: "Andre Whitfield", email: "awhitfield@corvidtel.example", title: "SVP Customer Care", companyName: "Corvid Telecom", companyDomain: "corvidtel.example", companySize: "5001+", industry: "telecommunications" }],
  ["p-8", "s-hannah", { fullName: "Monica Reyes-Hart", email: "mreyeshart@summitlife.example", title: "VP Customer Experience", companyName: "Summit Life", companyDomain: "summitlife.example", companySize: "1001-5000", industry: "insurance" }],
  ["p-9", "s-priya", { fullName: "Grace Liu", email: "Grace.Liu@granitestate.example", title: "Head of Contact Center Operations", companyName: "Granite State Insurance", companyDomain: "granitestate.example", companySize: "5001+", industry: "insurance" }],
  ["p-10", "s-priya", { fullName: "Dr. Owen Bramley", email: "obramley@lakeshorehealth.example", title: "Chief Information Security Officer", companyName: "Lakeshore Health System", companyDomain: "lakeshorehealth.example", companySize: "5001+", industry: "healthcare" }],
  ["p-11", "s-daniel", { fullName: "Karen Whitlock", email: "kwhitlock@ironvale.example", title: "Chief Financial Officer", companyName: "Ironvale Tools", companyDomain: "ironvale.example", companySize: "1001-5000", industry: "manufacturing" }],
  ["p-12", "s-tomasz", { fullName: "Luis Carrera", email: "lcarrera@kesslerfoods.example", title: "VP Transportation", companyName: "Kessler Foods", companyDomain: "kesslerfoods.example", companySize: "5001+", industry: "manufacturing" }],
  ["p-13", "s-daniel", { fullName: "Naomi Fischer", email: "nfischer@westbrookbank.example", title: "Chief Operating Officer", companyName: "Westbrook Bank", companyDomain: "westbrookbank.example", companySize: "1001-5000", industry: "financial_services" }],
  ["p-14", "s-hannah", { fullName: "Calvin Brooks", email: "cbrooks@tidewatercable.example", title: "Director of Care Operations", companyName: "Tidewater Cable", companyDomain: "tidewatercable.example", companySize: "1001-5000", industry: "telecommunications" }],
  ["p-15", "s-priya", { fullName: "Imani Grant", email: "igrant@crestview.example", title: "VP Member Experience", companyName: "Crestview Health Plan", companyDomain: "crestview.example", companySize: "1001-5000", industry: "healthcare" }],
];
export const prospects: Prospect[] = prospectSeeds.map(([id, scoutId, p]) => ({ id, scoutId, ...p }));

// -----------------------------------------------------------------------------
// Introductions — history is generated from the path so it always obeys the rules
// -----------------------------------------------------------------------------
interface IntroSeed {
  id: string; campaignId: string; prospectId: string;
  path: IntroductionStatus[]; // statuses after "proposed", in order
  proposed: number; last: number; // days ago
  relationship: Relationship; years: number; context: string; relevance: string;
  deal?: DealStage[]; notes?: Partial<Record<IntroductionStatus, string>>;
  meetingInDays?: number; duplicateOf?: string; conflict?: string;
}

const seeds: IntroSeed[] = [
  {
    id: "i-301", campaignId: "c-201", prospectId: "p-1", proposed: 41, last: 6,
    path: ["under_review", "approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed", "qualification_verified", "reward_approved", "reward_paid"],
    deal: ["opportunity_created"], relationship: "former_colleague", years: 7,
    context: "Elena ran claims intake under me at Granite Shield for five years; we still have dinner every quarter.",
    relevance: "Harborline is consolidating three call centers into one and Elena told me in October she is evaluating voice automation for 2027.",
  },
  {
    id: "i-302", campaignId: "c-201", prospectId: "p-2", proposed: 26, last: 1,
    path: ["approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed"],
    relationship: "client", years: 4,
    context: "Robert was my client when I advised Pinecrest on member-services staffing in 2024; we speak every couple of months.",
    relevance: "Pinecrest's open-enrollment call spikes overwhelm their staff each November; Robert asked me for vendors who can absorb volume without hiring.",
  },
  {
    id: "i-303", campaignId: "c-201", prospectId: "p-3", proposed: 17, last: 2, meetingInDays: 4,
    path: ["under_review", "approved", "consent_confirmed", "introduction_made", "meeting_scheduled"],
    relationship: "former_manager_or_report", years: 9,
    context: "Grace reported to me for six years at Granite Shield before moving to Granite State; I was a reference for her current role.",
    relevance: "Her board has asked for a 20% cost-to-serve reduction in 2027 and she's building a business case for automation.",
  },
  {
    id: "i-304", campaignId: "c-202", prospectId: "p-4", proposed: 5, last: 1,
    path: ["approved"], relationship: "community", years: 3,
    context: "Samuel and I co-chair the Northeast CX Leaders roundtable and have presented together twice.",
    relevance: "Brightwave is rebuilding its digital care stack and Samuel mentioned voice is the gap he hasn't solved.",
  },
  {
    id: "i-305", campaignId: "c-203", prospectId: "p-5", proposed: 2, last: 2,
    path: [], relationship: "personal", years: 12,
    context: "Linda and I have been friends since business school and our families vacation together.",
    relevance: "Ostrander just added two banks after an acquisition and Linda complained the cash position now takes her team half a day.",
    conflict: "Linda is a close personal friend. I have no financial relationship with Ostrander.",
  },
  {
    id: "i-306", campaignId: "c-201", prospectId: "p-6", proposed: 20, last: 18,
    path: ["under_review", "rejected"], relationship: "client", years: 2,
    context: "Peter hired me in 2025 to review their scheduling process for front-desk calls.",
    relevance: "They have long hold times on their appointment line and want to automate rescheduling.",
    notes: { rejected: "Below our 500-employee minimum and call volume is too low to qualify." },
  },
  {
    id: "i-307", campaignId: "c-202", prospectId: "p-7", proposed: 9, last: 1,
    path: ["approved", "consent_confirmed"], relationship: "client", years: 8,
    context: "Andre was my largest account at Brightline Networks for eight years; I managed the relationship end to end.",
    relevance: "Corvid's care NPS dropped after their billing migration and Andre is under pressure to cut wait times before Q2.",
  },
  {
    id: "i-308", campaignId: "c-201", prospectId: "p-8", proposed: 1, last: 1,
    path: [], relationship: "former_colleague", years: 5,
    context: "Monica and I worked together at a CX consultancy for three years and stay in touch through the same peer group.",
    relevance: "Summit Life is expanding its service center and Monica asked about automation for after-hours calls.",
  },
  {
    id: "i-309", campaignId: "c-201", prospectId: "p-9", proposed: 3, last: 3, duplicateOf: "i-303",
    path: [], relationship: "community", years: 2,
    context: "I met Grace at an industry security and operations summit and we have stayed in touch since.",
    relevance: "She mentioned her team is looking at AI for call handling to reduce costs.",
  },
  {
    id: "i-310", campaignId: "c-204", prospectId: "p-10", proposed: 30, last: 3,
    path: ["approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed", "qualification_verified", "reward_approved"],
    relationship: "former_colleague", years: 10,
    context: "Owen and I ran security at neighbouring health systems and co-founded a regional CISO working group.",
    relevance: "Lakeshore failed a device-inventory audit finding this year and Owen has budget to fix it in Q1.",
  },
  {
    id: "i-311", campaignId: "c-203", prospectId: "p-11", proposed: 36, last: 8,
    path: ["under_review", "approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed", "qualification_verified", "reward_approved", "reward_paid"],
    deal: ["opportunity_created", "closed_won"], relationship: "former_colleague", years: 6,
    context: "Karen and I worked together in Ostrander's finance team for six years before she joined Ironvale.",
    relevance: "Ironvale has 22 bank accounts across four countries and forecasts cash in a shared spreadsheet.",
  },
  {
    id: "i-312", campaignId: "c-205", prospectId: "p-12", proposed: 14, last: 1,
    path: ["approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed"],
    relationship: "client", years: 5,
    context: "I redesigned Kessler's Midwest distribution network in 2023 and worked with Luis weekly for a year.",
    relevance: "Kessler's truckload rates are 9% above market on their top lanes and Luis is re-bidding in February.",
  },
  {
    id: "i-313", campaignId: "c-201", prospectId: "p-13", proposed: 2, last: 1,
    path: ["under_review"], relationship: "board_or_advisor", years: 3,
    context: "Naomi and I sit on the advisory board of a regional fintech accelerator and meet monthly.",
    relevance: "Westbrook is replacing its IVR in 2027 and Naomi is gathering vendor options before an RFP.",
  },
  {
    id: "i-314", campaignId: "c-202", prospectId: "p-14", proposed: 24, last: 4,
    path: ["approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "no_show", "disputed"],
    relationship: "client", years: 6,
    context: "Calvin was a key contact on the Tidewater account I managed for six years.",
    relevance: "Tidewater's care team is understaffed after a reorg and Calvin is looking at automation options.",
    notes: {
      no_show: "Prospect did not join the scheduled call and did not respond to two follow-ups.",
      disputed: "Calvin had a family emergency that morning and has already asked to rebook — he emailed both of us.",
    },
  },
  {
    id: "i-315", campaignId: "c-201", prospectId: "p-15", proposed: 33, last: 2,
    path: ["approved", "consent_confirmed", "introduction_made", "meeting_scheduled", "meeting_completed", "qualification_verified"],
    relationship: "former_colleague", years: 4,
    context: "Imani and I worked together on a payer security program for four years.",
    relevance: "Crestview is consolidating member-services vendors and Imani is running the evaluation.",
  },
];

/** Picks who made a move, using the same rules the app enforces. */
function actorFor(from: IntroductionStatus, to: IntroductionStatus): Actor {
  for (const a of ["system", "scout", "company", "admin"] as Actor[]) if (canTransition(from, to, a)) return a;
  throw new Error(`fixture path not allowed: ${from} -> ${to}`);
}

function buildIntroduction(s: IntroSeed): Introduction {
  const c = campaigns.find((x) => x.id === s.campaignId)!;
  const p = prospects.find((x) => x.id === s.prospectId)!;
  const exclusion = exclusions.some((e) => e.orgId === c.orgId && (p.companyDomain === e.domain || p.companyDomain.endsWith(`.${e.domain}`)));
  const steps = s.path.length + (s.deal?.length ?? 0);
  const span = s.proposed - s.last;
  const at = (k: number) => daysAgo(s.proposed - (steps ? (span * k) / steps : 0));
  const history: HistoryEvent[] = [{ at: daysAgo(s.proposed), actor: "scout", track: "status", from: null, to: "proposed", note: "Introduction proposed" }];
  let status: IntroductionStatus = "proposed";
  let meetingAt: string | undefined;
  s.path.forEach((to, k) => {
    const note = s.notes?.[to] ?? (to === "consent_confirmed" ? "Prospect confirmed the introduction and the relationship" : undefined);
    history.push({ at: at(k + 1), actor: actorFor(status, to), track: "status", from: status, to, note });
    if (to === "meeting_scheduled") meetingAt = s.meetingInDays ? daysAhead(s.meetingInDays) : at(k + 1.5);
    status = to;
  });
  let dealStage: DealStage = "none";
  (s.deal ?? []).forEach((to, k) => {
    history.push({ at: at(s.path.length + k + 1), actor: "company", track: "deal", from: dealStage, to });
    dealStage = to;
  });
  const consent: ConsentState = s.path.includes("consent_confirmed") ? "granted" : s.path.includes("approved") ? "requested" : "none";
  return {
    id: s.id, campaignId: c.id, orgId: c.orgId, scoutId: p.scoutId, prospectId: p.id, status, dealStage, consent,
    prospectTitle: p.title, prospectCompany: p.companyName, prospectCompanyDomain: p.companyDomain,
    prospectCompanySize: p.companySize, prospectIndustry: p.industry,
    relationship: s.relationship, relationshipYears: s.years, relationshipContext: s.context, relevanceNote: s.relevance,
    hasConflict: Boolean(s.conflict), conflictDetails: s.conflict,
    ownershipExpiresAt: new Date(Date.parse(daysAgo(s.proposed)) + c.ownershipWindowDays * 86_400_000).toISOString(),
    duplicateOf: s.duplicateOf, exclusionMatch: exclusion,
    rejectionReason: s.notes?.rejected ?? s.notes?.duplicate,
    meetingAt, proposedAt: daysAgo(s.proposed), updatedAt: history[history.length - 1].at, history,
  };
}

export const introductions: Introduction[] = seeds.map(buildIntroduction);

/** Ledger lines implied by an introduction's state, mirroring the SQL functions. */
export function ledgerFor(i: Introduction, c: Campaign): LedgerLine[] {
  const out: LedgerLine[] = [];
  const verified = i.history.find((h) => h.track === "status" && h.to === "qualification_verified");
  if (verified) {
    const status = i.status === "reward_paid" ? "paid" : i.status === "reward_approved" ? "approved"
      : i.status === "rejected" || i.status === "duplicate" ? "void" : "pending";
    out.push(
      { id: `${i.id}-m1`, introductionId: i.id, orgId: i.orgId, scoutId: null, kind: "meeting", account: "company_payable", amountCents: -c.meetingBountyCents, status, memo: "Qualified meeting", createdAt: verified.at },
      { id: `${i.id}-m2`, introductionId: i.id, orgId: i.orgId, scoutId: i.scoutId, kind: "meeting", account: "scout_payable", amountCents: c.scoutMeetingRewardCents, status, memo: "Scout meeting reward", createdAt: verified.at },
      { id: `${i.id}-m3`, introductionId: i.id, orgId: i.orgId, scoutId: null, kind: "meeting", account: "platform_revenue", amountCents: c.meetingFeeCents, status, memo: "Platform fee", createdAt: verified.at },
    );
  }
  const won = i.history.find((h) => h.track === "deal" && h.to === "closed_won");
  if (won && c.dealBonusCents && c.dealFeeCents !== null && c.scoutDealRewardCents !== null) {
    out.push(
      { id: `${i.id}-d1`, introductionId: i.id, orgId: i.orgId, scoutId: null, kind: "deal_bonus", account: "company_payable", amountCents: -c.dealBonusCents, status: "pending", memo: "Closed-deal bonus", createdAt: won.at },
      { id: `${i.id}-d2`, introductionId: i.id, orgId: i.orgId, scoutId: i.scoutId, kind: "deal_bonus", account: "scout_payable", amountCents: c.scoutDealRewardCents, status: "pending", memo: "Scout deal bonus", createdAt: won.at },
      { id: `${i.id}-d3`, introductionId: i.id, orgId: i.orgId, scoutId: null, kind: "deal_bonus", account: "platform_revenue", amountCents: c.dealFeeCents, status: "pending", memo: "Platform fee", createdAt: won.at },
    );
  }
  return out;
}

export const ledger: LedgerLine[] = introductions.flatMap((i) => ledgerFor(i, campaigns.find((c) => c.id === i.campaignId)!));

// -----------------------------------------------------------------------------
// Integrity, audit and notifications
// -----------------------------------------------------------------------------
export const disputes: Dispute[] = [
  {
    id: "d-1", introductionId: "i-314", raisedBy: "Hannah Cole", kind: "no_show", status: "open", createdAt: daysAgo(4),
    description: "The prospect had a family emergency the morning of the call and emailed both me and Cadence to rebook. I'd like the no-show reversed so the meeting can be rescheduled.",
  },
  {
    id: "d-2", introductionId: "i-309", raisedBy: "Jordan Ellis (Cadence Voice)", kind: "duplicate", status: "under_review", createdAt: daysAgo(3),
    description: "This appears to be the same prospect as an introduction we approved two weeks ago from another Scout.",
  },
];

export const riskFlags: RiskFlag[] = [
  { id: "r-1", entity: "introduction", entityId: "i-309", reason: "Possible duplicate of an earlier introduction (same email after normalisation)", severity: "medium", status: "open", createdAt: daysAgo(3) },
  { id: "r-2", entity: "introduction", entityId: "i-308", reason: "Prospect's company is on the company's exclusion list", severity: "low", status: "open", createdAt: daysAgo(1) },
  { id: "r-3", entity: "scout", entityId: "s-ana", reason: "Signed up with a personal email domain; LinkedIn not yet verified", severity: "low", status: "open", createdAt: daysAgo(1) },
];

export const auditLog: AuditEntry[] = [
  { id: "a-9", at: daysAgo(1), actor: "Cadence Voice", action: "introduction.meeting_completed", entity: "i-302" },
  { id: "a-8", at: daysAgo(2), actor: "Meridian Procure", action: "campaign.submitted_for_review", entity: "c-208" },
  { id: "a-7", at: daysAgo(3), actor: "Scoutlane Ops", action: "introduction.reward_approved", entity: "i-310", detail: "Meeting confirmed by both parties" },
  { id: "a-6", at: daysAgo(4), actor: "Hannah Cole", action: "introduction.disputed", entity: "i-314" },
  { id: "a-5", at: daysAgo(6), actor: "Scoutlane Ops", action: "introduction.reward_paid", entity: "i-301", detail: "Simulated payout" },
  { id: "a-4", at: daysAgo(16), actor: "Scoutlane Ops", action: "campaign.approved", entity: "c-206" },
  { id: "a-3", at: daysAgo(28), actor: "Scoutlane Ops", action: "campaign.approved", entity: "c-202" },
  { id: "a-2", at: daysAgo(45), actor: "Scoutlane Ops", action: "campaign.approved", entity: "c-201" },
  { id: "a-1", at: daysAgo(110), actor: "Scoutlane Ops", action: "scout.verification.verified", entity: "s-mara" },
];

export const notifications: Notification[] = [
  { id: "n-1", audience: "scout", at: daysAgo(1), title: "Meeting completed", body: "Cadence Voice confirmed the meeting with the COO at Pinecrest Health Plan. Scoutlane is verifying it.", href: "/scout/introductions/i-302", read: false },
  { id: "n-2", audience: "scout", at: daysAgo(1), title: "Approved — waiting on your prospect", body: "Cadence Voice approved your introduction at Brightwave Mobile. We've emailed Samuel a confirmation link.", href: "/scout/introductions/i-304", read: false },
  { id: "n-3", audience: "scout", at: daysAgo(6), title: "Reward paid", body: "$600 for your Harborline Mutual introduction was paid (simulated).", href: "/scout/earnings", read: true },
  { id: "n-4", audience: "scout", at: daysAgo(18), title: "Introduction not accepted", body: "Bayside Dental Group was below the campaign's 500-employee minimum.", href: "/scout/introductions/i-306", read: true },
  { id: "n-5", audience: "company", at: daysAgo(1), title: "New introduction", body: "VP Customer Experience at Summit Life — matches your exclusion list.", href: "/company/introductions/i-308", read: false },
  { id: "n-6", audience: "company", at: daysAgo(1), title: "New introduction", body: "Chief Operating Officer at Westbrook Bank, from Daniel Reyes.", href: "/company/introductions/i-313", read: false },
  { id: "n-7", audience: "company", at: daysAgo(2), title: "Meeting in 4 days", body: "Head of Contact Center Operations, Granite State Insurance.", href: "/company/meetings", read: true },
];

/** Campaigns the demo Scout has saved. */
export const savedCampaigns: Record<string, string[]> = { "s-mara": ["c-204", "c-206"] };
