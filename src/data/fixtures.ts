/**
 * FICTIONAL development data. Every company, person and email here is invented.
 * Shapes mirror the database rows (camelCased) so the swap to Supabase queries
 * in src/server/queries.ts is mechanical.
 */
import { computeSplit } from "@/lib/domain/money";
import type { Sector, Seniority, WorkMode } from "@/lib/domain/sectors";
import type { StatusEvent, SubmissionStatus } from "@/lib/domain/submission-status";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected" | "suspended";
export type BountyStatus = "draft" | "pending_review" | "published" | "paused" | "closed" | "filled" | "rejected";

export interface Organization {
  id: string;
  slug: string;
  name: string;
  sector: Sector;
  headquarters: string;
  headcountBand: string;
  website: string;
  description: string;
  verification: VerificationStatus;
  placementsCount: number;
  medianDaysToHire: number;
}

export interface Bounty {
  id: string;
  orgId: string;
  title: string;
  sector: Sector;
  seniority: Seniority;
  workMode: WorkMode;
  locations: string[];
  salaryMinCents: number;
  salaryMaxCents: number;
  summary: string;
  description: string;
  mustHave: string[];
  niceToHave: string[];
  skills: string[];
  bountyCents: number;
  platformFeeCents: number;
  scoutRewardCents: number;
  guaranteeDays: number;
  ownershipWindowDays: number;
  status: BountyStatus;
  publishedAt: string;
  closesAt: string;
  submissionsCount: number;
  interviewingCount: number;
}

export interface Scout {
  id: string;
  handle: string;
  name: string;
  headline: string;
  location: string;
  bio: string;
  specializations: Sector[];
  skills: string[];
  verification: VerificationStatus;
  reputation: number;
  submissions: number;
  placements: number;
  acceptanceRate: number; // 0..1 share of submissions accepted for screening
  joinedAt: string;
}

export interface Submission {
  id: string;
  bountyId: string;
  scoutId: string;
  candidate: { name: string; title: string; company: string; location: string; years: number };
  consent: "requested" | "granted" | "revoked";
  status: SubmissionStatus;
  submittedAt: string;
  ownershipExpiresAt: string;
  duplicateOf?: string;
  history: StatusEvent[];
}

export interface LedgerLine {
  id: string;
  submissionId: string;
  account: "employer_payable" | "scout_payable" | "platform_revenue";
  amountCents: number;
  status: "pending" | "approved" | "paid" | "void";
  createdAt: string;
  memo: string;
}

export const NOW = "2026-12-11T12:00:00Z";
const d = (daysAgo: number) => new Date(Date.parse(NOW) - daysAgo * 86_400_000).toISOString();
const ahead = (days: number) => new Date(Date.parse(NOW) + days * 86_400_000).toISOString();

export const organizations: Organization[] = [
  {
    id: "org-halcyon", slug: "halcyon-ai", name: "Halcyon AI", sector: "ai", headquarters: "San Francisco, CA",
    headcountBand: "51–200", website: "https://halcyon.example", verification: "verified",
    placementsCount: 7, medianDaysToHire: 34,
    description: "Halcyon builds evaluation and monitoring infrastructure for production language-model systems. Series B, research-led team of 120.",
  },
  {
    id: "org-ledgerworks", slug: "ledgerworks", name: "Ledgerworks", sector: "fintech", headquarters: "New York, NY",
    headcountBand: "201–500", website: "https://ledgerworks.example", verification: "verified",
    placementsCount: 12, medianDaysToHire: 41,
    description: "Real-time treasury and settlement APIs for mid-market banks. Processes $4B monthly across 30 partner institutions.",
  },
  {
    id: "org-parapet", slug: "parapet-security", name: "Parapet Security", sector: "security", headquarters: "Austin, TX",
    headcountBand: "51–200", website: "https://parapet.example", verification: "verified",
    placementsCount: 4, medianDaysToHire: 29,
    description: "Cloud detection and response for Kubernetes-heavy engineering organizations.",
  },
  {
    id: "org-kestrel", slug: "kestrel-protocol", name: "Kestrel Protocol", sector: "web3", headquarters: "Remote (Lisbon)",
    headcountBand: "11–50", website: "https://kestrel.example", verification: "verified",
    placementsCount: 3, medianDaysToHire: 26,
    description: "Zero-knowledge proving infrastructure for rollups. Fully remote, async-first team across 14 countries.",
  },
  {
    id: "org-tessellate", slug: "tessellate", name: "Tessellate", sector: "devinfra", headquarters: "Seattle, WA",
    headcountBand: "51–200", website: "https://tessellate.example", verification: "verified",
    placementsCount: 5, medianDaysToHire: 38,
    description: "Build caching and remote execution for monorepos with thousands of engineers.",
  },
  {
    id: "org-meridian", slug: "meridian-systems", name: "Meridian Systems", sector: "enterprise", headquarters: "Chicago, IL",
    headcountBand: "501–1000", website: "https://meridian.example", verification: "pending",
    placementsCount: 0, medianDaysToHire: 0,
    description: "Procurement and contract-lifecycle software for regulated industries.",
  },
];

type BountySeed = Omit<Bounty, "platformFeeCents" | "scoutRewardCents" | "bountyCents" | "ownershipWindowDays" | "status" | "publishedAt" | "closesAt"> & {
  bounty: number; status?: BountyStatus; published: number; closesIn: number;
};

const seeds: BountySeed[] = [
  {
    id: "b-1042", orgId: "org-ledgerworks", title: "Senior Software Engineer, Settlement Core", sector: "fintech", seniority: "senior",
    workMode: "hybrid", locations: ["New York, NY"], salaryMinCents: 19_000_000, salaryMaxCents: 23_500_000, bounty: 20_000,
    summary: "Own the double-entry settlement engine that moves money between partner banks in real time.",
    description: "You will join a team of six engineers responsible for the settlement core: idempotent payment orchestration, ledger invariants, and reconciliation with partner banks. Expect to lead design reviews, own on-call for a tier-0 service, and mentor two mid-level engineers.",
    mustHave: ["6+ years building backend systems in production", "Experience with double-entry ledgers or payment rails", "Strong Postgres fundamentals"],
    niceToHave: ["Go or Kotlin", "ISO 20022 / FedNow exposure"], skills: ["Go", "Postgres", "Kafka", "Payments"],
    guaranteeDays: 90, published: 6, closesIn: 54, submissionsCount: 9, interviewingCount: 3,
  },
  {
    id: "b-1043", orgId: "org-halcyon", title: "Staff ML Engineer, Evaluation Platform", sector: "ai", seniority: "staff",
    workMode: "remote", locations: ["US", "Canada"], salaryMinCents: 26_000_000, salaryMaxCents: 32_000_000, bounty: 35_000,
    summary: "Design the evaluation harness that 400+ customer teams use to measure model regressions before release.",
    description: "Lead the technical direction of our evaluation platform: distributed eval execution, statistical significance for model comparisons, and the data model behind regression tracking.",
    mustHave: ["Shipped ML infrastructure used by other teams", "Python and one systems language", "Comfort with experimental statistics"],
    niceToHave: ["LLM evaluation methods", "Ray or similar distributed compute"], skills: ["Python", "Rust", "Ray", "LLM evals"],
    guaranteeDays: 90, published: 3, closesIn: 60, submissionsCount: 14, interviewingCount: 2,
  },
  {
    id: "b-1044", orgId: "org-parapet", title: "Detection Engineer", sector: "security", seniority: "senior",
    workMode: "remote", locations: ["US"], salaryMinCents: 17_000_000, salaryMaxCents: 21_000_000, bounty: 18_000,
    summary: "Write and tune detections for container runtime threats across 2,000+ customer clusters.",
    description: "Build detection content and the pipeline that tests it: replaying attack telemetry, measuring false-positive rates, and shipping rules safely to production.",
    mustHave: ["Hands-on detection engineering or threat hunting", "Linux internals and container runtime knowledge"],
    niceToHave: ["eBPF", "Sigma rules", "Incident response background"], skills: ["eBPF", "Kubernetes", "Sigma", "Python"],
    guaranteeDays: 90, published: 11, closesIn: 40, submissionsCount: 6, interviewingCount: 1,
  },
  {
    id: "b-1045", orgId: "org-kestrel", title: "Protocol Engineer, ZK Prover", sector: "web3", seniority: "senior",
    workMode: "remote", locations: ["Anywhere (UTC−5 to UTC+3)"], salaryMinCents: 18_000_000, salaryMaxCents: 24_000_000, bounty: 30_000,
    summary: "Optimize a production zk-SNARK prover; cut proving time and cost for rollup operators.",
    description: "Work on GPU acceleration of polynomial commitments, memory layout of witness generation, and correctness tooling for circuits.",
    mustHave: ["Rust in performance-critical contexts", "Understanding of elliptic-curve cryptography"],
    niceToHave: ["CUDA", "Published ZK research"], skills: ["Rust", "CUDA", "ZK proofs", "Cryptography"],
    guaranteeDays: 120, published: 2, closesIn: 75, submissionsCount: 4, interviewingCount: 0,
  },
  {
    id: "b-1046", orgId: "org-tessellate", title: "Senior Engineer, Remote Execution", sector: "devinfra", seniority: "senior",
    workMode: "hybrid", locations: ["Seattle, WA", "Remote (US)"], salaryMinCents: 18_500_000, salaryMaxCents: 22_500_000, bounty: 22_000,
    summary: "Scale the scheduler that runs 40M build actions a day across customer fleets.",
    description: "Own scheduling, caching, and worker autoscaling for our remote execution service. Close collaboration with customers' build teams.",
    mustHave: ["Distributed systems at scale", "Go, Rust, or C++"], niceToHave: ["Bazel or Buck internals", "gRPC"],
    skills: ["Go", "Bazel", "gRPC", "Kubernetes"],
    guaranteeDays: 90, published: 15, closesIn: 30, submissionsCount: 11, interviewingCount: 4,
  },
  {
    id: "b-1047", orgId: "org-halcyon", title: "Founding Product Designer", sector: "ai", seniority: "senior",
    workMode: "onsite", locations: ["San Francisco, CA"], salaryMinCents: 17_500_000, salaryMaxCents: 21_000_000, bounty: 15_000,
    summary: "First design hire. Shape how ML engineers inspect, compare and debug model behaviour.",
    description: "Partner with founders and research leads to define the product surface for evaluation and monitoring. Strong systems thinking for data-dense UIs required.",
    mustHave: ["Portfolio of data-dense B2B tools", "Prototyping in code or high-fidelity tools"], niceToHave: ["ML or developer-tools background"],
    skills: ["Product design", "Prototyping", "Data visualization"],
    guaranteeDays: 90, published: 20, closesIn: 25, submissionsCount: 17, interviewingCount: 2,
  },
  {
    id: "b-1048", orgId: "org-ledgerworks", title: "Engineering Manager, Risk Platform", sector: "fintech", seniority: "staff",
    workMode: "hybrid", locations: ["New York, NY"], salaryMinCents: 24_000_000, salaryMaxCents: 28_000_000, bounty: 32_000,
    summary: "Lead 8 engineers building real-time fraud and credit-risk decisioning.",
    description: "Hire, grow and lead the risk platform team. Partner with compliance and data science on model deployment and auditability.",
    mustHave: ["3+ years managing backend engineering teams", "Fintech or regulated-industry experience"], niceToHave: ["Feature stores", "Model governance"],
    skills: ["Leadership", "Risk", "Streaming systems"],
    guaranteeDays: 120, published: 9, closesIn: 45, submissionsCount: 5, interviewingCount: 2,
  },
  {
    id: "b-1049", orgId: "org-parapet", title: "Staff Security Engineer, Cloud Posture", sector: "security", seniority: "staff",
    workMode: "remote", locations: ["US", "UK"], salaryMinCents: 22_000_000, salaryMaxCents: 26_500_000, bounty: 28_000,
    summary: "Set technical direction for posture management across AWS, GCP and Azure.",
    description: "Architect the graph model of cloud resources and identities, and the policy engine evaluating it continuously.",
    mustHave: ["Deep AWS IAM knowledge", "Built security products, not just used them"], niceToHave: ["Graph databases", "OPA / Rego"],
    skills: ["AWS", "IAM", "Go", "Graph models"],
    guaranteeDays: 90, published: 1, closesIn: 89, submissionsCount: 1, interviewingCount: 0,
  },
  {
    id: "b-1050", orgId: "org-tessellate", title: "Developer Advocate, Build Performance", sector: "devinfra", seniority: "mid",
    workMode: "remote", locations: ["US", "EU"], salaryMinCents: 14_000_000, salaryMaxCents: 17_000_000, bounty: 12_000,
    summary: "Teach large engineering orgs how to make builds fast, through talks, docs and hands-on migrations.",
    description: "Write technical content, run migration workshops with customers and feed field insights back to product.",
    mustHave: ["Shipped software professionally", "Public technical writing or talks"], niceToHave: ["Bazel", "Monorepo migrations"],
    skills: ["Technical writing", "Bazel", "Public speaking"],
    guaranteeDays: 60, published: 27, closesIn: 12, submissionsCount: 8, interviewingCount: 1,
  },
  {
    id: "b-1051", orgId: "org-kestrel", title: "Smart Contract Security Engineer", sector: "web3", seniority: "senior",
    workMode: "remote", locations: ["Anywhere"], salaryMinCents: 17_000_000, salaryMaxCents: 23_000_000, bounty: 25_000,
    summary: "Review and harden bridge and settlement contracts before mainnet upgrades.",
    description: "Perform internal audits, build invariant tests and fuzzing harnesses, and coordinate with external auditors.",
    mustHave: ["Solidity auditing experience", "Foundry fuzz / invariant testing"], niceToHave: ["Public audit reports", "Formal verification"],
    skills: ["Solidity", "Foundry", "Security review"],
    guaranteeDays: 90, published: 5, closesIn: 50, submissionsCount: 3, interviewingCount: 1,
  },
  {
    id: "b-1052", orgId: "org-meridian", title: "Principal Engineer, Platform Modernization", sector: "enterprise", seniority: "principal",
    workMode: "hybrid", locations: ["Chicago, IL"], salaryMinCents: 25_000_000, salaryMaxCents: 30_000_000, bounty: 40_000,
    status: "pending_review", summary: "Lead the move from a monolith to a modular platform for 300 enterprise customers.",
    description: "Own the architecture roadmap, migration strategy and engineering standards across four product teams.",
    mustHave: ["Led a large-scale platform migration", "Java or .NET at enterprise scale"], niceToHave: ["Multi-tenant SaaS"],
    skills: ["Java", "Architecture", "Migration"],
    guaranteeDays: 120, published: 0, closesIn: 90, submissionsCount: 0, interviewingCount: 0,
  },
];

export const bounties: Bounty[] = seeds.map(({ bounty, published, closesIn, status, ...rest }) => {
  const split = computeSplit(bounty * 100);
  return {
    ...rest,
    bountyCents: split.bountyCents,
    platformFeeCents: split.platformFeeCents,
    scoutRewardCents: split.scoutRewardCents,
    ownershipWindowDays: 180,
    status: status ?? "published",
    publishedAt: d(published),
    closesAt: ahead(closesIn),
  };
});

export const scouts: Scout[] = [
  {
    id: "u-scout-1", handle: "mara_okafor", name: "Mara Okafor", headline: "Former payments engineer · fintech & infra network",
    location: "Brooklyn, NY", verification: "verified", reputation: 842, submissions: 38, placements: 6, acceptanceRate: 0.61, joinedAt: d(410),
    specializations: ["fintech", "devinfra"], skills: ["Backend", "Payments", "Platform"],
    bio: "Eight years as a backend engineer at two payments companies before moving into independent technical recruiting. I only submit people I've worked with or vetted in a technical conversation.",
  },
  {
    id: "u-scout-2", handle: "teo_lindqvist", name: "Teo Lindqvist", headline: "ML researcher network · Nordics & Bay Area",
    location: "Stockholm, SE", verification: "verified", reputation: 615, submissions: 22, placements: 3, acceptanceRate: 0.55, joinedAt: d(260),
    specializations: ["ai"], skills: ["ML research", "Evaluation", "Infrastructure"],
    bio: "PhD dropout turned ML infra lead. I know who actually built the eval systems you read about.",
  },
  {
    id: "u-scout-3", handle: "priya_raman", name: "Priya Raman", headline: "Security leader · detection & cloud security",
    location: "Austin, TX", verification: "verified", reputation: 530, submissions: 17, placements: 3, acceptanceRate: 0.65, joinedAt: d(300),
    specializations: ["security"], skills: ["Detection", "Cloud security", "IR"],
    bio: "Ran a detection team for six years. I refer people from the incident-response and detection community.",
  },
  {
    id: "u-scout-4", handle: "jules_carvalho", name: "Jules Carvalho", headline: "Independent recruiter · ZK and protocol engineering",
    location: "Lisbon, PT", verification: "verified", reputation: 410, submissions: 25, placements: 2, acceptanceRate: 0.4, joinedAt: d(190),
    specializations: ["web3", "security"], skills: ["Protocol", "Cryptography", "Smart contracts"],
    bio: "Four years recruiting exclusively for protocol teams.",
  },
  {
    id: "u-scout-5", handle: "dana_whitfield", name: "Dana Whitfield", headline: "Engineering manager · enterprise SaaS",
    location: "Denver, CO", verification: "pending", reputation: 0, submissions: 0, placements: 0, acceptanceRate: 0, joinedAt: d(4),
    specializations: ["enterprise", "devinfra"], skills: ["Java", "Platform"],
    bio: "Applying to scout for platform and enterprise engineering roles.",
  },
];

const hist = (pairs: [SubmissionStatus, number, string?][]): StatusEvent[] =>
  pairs.map(([to, ago, note], i) => ({ from: i === 0 ? null : pairs[i - 1][0], to, at: d(ago), note }));

export const submissions: Submission[] = [
  {
    id: "s-2201", bountyId: "b-1042", scoutId: "u-scout-1", consent: "granted", status: "final_interview",
    candidate: { name: "Elena Marsh", title: "Senior Backend Engineer", company: "Fictional Payments Co.", location: "Jersey City, NJ", years: 9 },
    submittedAt: d(5), ownershipExpiresAt: ahead(175),
    history: hist([["submitted", 5], ["under_review", 5], ["accepted_for_screening", 4, "Strong ledger background"], ["interviewing", 3], ["final_interview", 1, "Onsite scheduled Dec 15"]]),
  },
  {
    id: "s-2202", bountyId: "b-1042", scoutId: "u-scout-1", consent: "granted", status: "interviewing",
    candidate: { name: "Omar Haddad", title: "Staff Engineer", company: "Example Clearing Ltd.", location: "Remote (NJ)", years: 11 },
    submittedAt: d(4), ownershipExpiresAt: ahead(176),
    history: hist([["submitted", 4], ["under_review", 4], ["accepted_for_screening", 3], ["interviewing", 2]]),
  },
  {
    id: "s-2203", bountyId: "b-1042", scoutId: "u-scout-3", consent: "requested", status: "submitted",
    candidate: { name: "Consent pending", title: "Backend Engineer", company: "—", location: "New York, NY", years: 7 },
    submittedAt: d(0), ownershipExpiresAt: ahead(180),
    history: hist([["submitted", 0]]),
  },
  {
    id: "s-2204", bountyId: "b-1042", scoutId: "u-scout-4", consent: "granted", status: "under_review", duplicateOf: "s-2202",
    candidate: { name: "Omar Haddad", title: "Staff Engineer", company: "Example Clearing Ltd.", location: "Remote (NJ)", years: 11 },
    submittedAt: d(1), ownershipExpiresAt: ahead(179),
    history: hist([["submitted", 1], ["under_review", 1]]),
  },
  {
    id: "s-2205", bountyId: "b-1042", scoutId: "u-scout-1", consent: "granted", status: "rejected",
    candidate: { name: "Rui Tanaka", title: "Backend Engineer", company: "Sample Neobank", location: "Brooklyn, NY", years: 5 },
    submittedAt: d(6), ownershipExpiresAt: ahead(174),
    history: hist([["submitted", 6], ["under_review", 6], ["rejected", 5, "Looking for more ledger depth"]]),
  },
  {
    id: "s-2206", bountyId: "b-1048", scoutId: "u-scout-1", consent: "granted", status: "offer_extended",
    candidate: { name: "Grace Abernathy", title: "Engineering Manager", company: "Placeholder Bank", location: "New York, NY", years: 13 },
    submittedAt: d(9), ownershipExpiresAt: ahead(171),
    history: hist([["submitted", 9], ["under_review", 9], ["accepted_for_screening", 8], ["interviewing", 7], ["final_interview", 4], ["offer_extended", 1]]),
  },
  {
    id: "s-2207", bountyId: "b-1046", scoutId: "u-scout-1", consent: "granted", status: "guarantee_period",
    candidate: { name: "Lucas Petrov", title: "Senior SRE", company: "Demo Cloud Inc.", location: "Seattle, WA", years: 8 },
    submittedAt: d(78), ownershipExpiresAt: ahead(102),
    history: hist([["submitted", 78], ["under_review", 77], ["accepted_for_screening", 75], ["interviewing", 70], ["offer_extended", 62], ["offer_accepted", 60], ["hired", 46, "Start date Oct 26"], ["guarantee_period", 46]]),
  },
  {
    id: "s-2208", bountyId: "b-1043", scoutId: "u-scout-2", consent: "granted", status: "accepted_for_screening",
    candidate: { name: "Ingrid Solberg", title: "ML Infrastructure Lead", company: "Sample Research Lab", location: "Oslo, NO", years: 10 },
    submittedAt: d(2), ownershipExpiresAt: ahead(178),
    history: hist([["submitted", 2], ["under_review", 2], ["accepted_for_screening", 1]]),
  },
  {
    id: "s-2209", bountyId: "b-1050", scoutId: "u-scout-1", consent: "granted", status: "bounty_payable",
    candidate: { name: "Noor Aziz", title: "Developer Advocate", company: "Example DevTools", location: "Remote (US)", years: 6 },
    submittedAt: d(170), ownershipExpiresAt: ahead(10),
    history: hist([["submitted", 170], ["under_review", 169], ["accepted_for_screening", 166], ["interviewing", 160], ["offer_extended", 150], ["offer_accepted", 148], ["hired", 135], ["guarantee_period", 135], ["bounty_payable", 2, "Guarantee elapsed"]]),
  },
  {
    id: "s-2210", bountyId: "b-1046", scoutId: "u-scout-1", consent: "granted", status: "bounty_paid",
    candidate: { name: "Hana Kobayashi", title: "Staff Engineer", company: "Demo Build Systems", location: "Remote (US)", years: 12 },
    submittedAt: d(260), ownershipExpiresAt: d(80),
    history: hist([["submitted", 260], ["under_review", 259], ["accepted_for_screening", 257], ["interviewing", 250], ["offer_extended", 240], ["offer_accepted", 238], ["hired", 225], ["guarantee_period", 225], ["bounty_payable", 135], ["bounty_paid", 128]]),
  },
  {
    id: "s-2211", bountyId: "b-1044", scoutId: "u-scout-1", consent: "granted", status: "withdrawn",
    candidate: { name: "Felix Brandt", title: "Threat Hunter", company: "Sample MSSP", location: "Remote (US)", years: 7 },
    submittedAt: d(10), ownershipExpiresAt: ahead(170),
    history: hist([["submitted", 10], ["under_review", 9], ["withdrawn", 7, "Candidate accepted another offer"]]),
  },
];

/** Simulated ledger lines (scout_payable side shown to scouts; three lines per placement). */
export const ledger: LedgerLine[] = submissions
  .filter((s) => ["guarantee_period", "bounty_payable", "bounty_paid"].includes(s.status))
  .flatMap((s) => {
    const b = bounties.find((x) => x.id === s.bountyId)!;
    const status: LedgerLine["status"] =
      s.status === "bounty_paid" ? "paid" : s.status === "bounty_payable" ? "approved" : "pending";
    const at = s.history.find((h) => h.to === "hired")!.at;
    return [
      { id: `${s.id}-e`, submissionId: s.id, account: "employer_payable", amountCents: -b.bountyCents, status, createdAt: at, memo: "Bounty obligation" },
      { id: `${s.id}-s`, submissionId: s.id, account: "scout_payable", amountCents: b.scoutRewardCents, status, createdAt: at, memo: "Scout reward" },
      { id: `${s.id}-p`, submissionId: s.id, account: "platform_revenue", amountCents: b.platformFeeCents, status, createdAt: at, memo: "Platform fee" },
    ] satisfies LedgerLine[];
  });

export interface AuditEntry { id: number; at: string; actor: string; action: string; entity: string }
export const auditLog: AuditEntry[] = [
  { id: 9013, at: d(0), actor: "ops@scoutline (admin)", action: "bounty.submitted_for_review", entity: "bounty b-1052" },
  { id: 9012, at: d(1), actor: "system", action: "submission.flagged_duplicate", entity: "submission s-2204" },
  { id: 9011, at: d(1), actor: "Erin Vale (Ledgerworks)", action: "submission.offer_extended", entity: "submission s-2206" },
  { id: 9010, at: d(2), actor: "ops@scoutline (admin)", action: "submission.bounty_payable", entity: "submission s-2209" },
  { id: 9009, at: d(4), actor: "ops@scoutline (admin)", action: "scout.verification.pending", entity: "scout dana_whitfield" },
  { id: 9008, at: d(6), actor: "Erin Vale (Ledgerworks)", action: "bounty.created", entity: "bounty b-1042" },
];

export interface Dispute { id: string; submissionId: string; kind: string; status: string; openedAt: string; summary: string }
export const disputes: Dispute[] = [
  { id: "dsp-31", submissionId: "s-2204", kind: "duplicate", status: "open", openedAt: d(1),
    summary: "Second scout submitted a candidate already owned by another scout at this employer. Second scout claims a direct relationship." },
  { id: "dsp-29", submissionId: "s-2207", kind: "attribution", status: "under_review", openedAt: d(20),
    summary: "Employer states the candidate had applied directly 3 weeks before the scout's submission." },
];

export const riskFlags = [
  { id: "rf-7", entity: "scout jules_carvalho", reason: "3 submissions flagged as duplicates in 7 days", severity: "medium" as const },
  { id: "rf-6", entity: "org meridian-systems", reason: "Email domain does not match website domain", severity: "low" as const },
];

/** Demo identities used until authentication is wired up (Milestone 2). */
export const DEMO = { scoutId: "u-scout-1", employerOrgId: "org-ledgerworks", employerName: "Erin Vale" };
