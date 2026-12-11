export const SECTORS = ["ai", "web3", "fintech", "security", "devinfra", "enterprise"] as const;
export type Sector = (typeof SECTORS)[number];

export const SECTOR_LABEL: Record<Sector, string> = {
  ai: "AI / ML",
  web3: "Blockchain & Web3",
  fintech: "Fintech",
  security: "Cybersecurity",
  devinfra: "Developer infrastructure",
  enterprise: "Enterprise software",
};

export const SENIORITY = ["junior", "mid", "senior", "staff", "principal", "executive"] as const;
export type Seniority = (typeof SENIORITY)[number];
export const SENIORITY_LABEL: Record<Seniority, string> = {
  junior: "Junior",
  mid: "Mid-level",
  senior: "Senior",
  staff: "Staff",
  principal: "Principal",
  executive: "Executive",
};

export const WORK_MODES = ["remote", "hybrid", "onsite"] as const;
export type WorkMode = (typeof WORK_MODES)[number];
export const WORK_MODE_LABEL: Record<WorkMode, string> = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site" };
