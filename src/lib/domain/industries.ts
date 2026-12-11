/** Targeting vocabularies. Mirrors the `industry` enum in the database. */

export const INDUSTRIES = {
  financial_services: "Financial services",
  insurance: "Insurance",
  healthcare: "Healthcare",
  telecommunications: "Telecommunications",
  retail: "Retail & e-commerce",
  manufacturing: "Manufacturing",
  logistics: "Logistics & supply chain",
  software: "Software & SaaS",
  public_sector: "Public sector",
  energy: "Energy & utilities",
  professional_services: "Professional services",
  media: "Media & entertainment",
} as const;
export type Industry = keyof typeof INDUSTRIES;

export const COMPANY_SIZES = {
  "1-50": "1–50 employees",
  "51-200": "51–200",
  "201-500": "201–500",
  "501-1000": "501–1,000",
  "1001-5000": "1,001–5,000",
  "5001+": "5,001+",
} as const;
export type CompanySize = keyof typeof COMPANY_SIZES;

export const REGIONS = {
  north_america: "North America",
  uk_ireland: "UK & Ireland",
  europe: "Continental Europe",
  apac: "Asia-Pacific",
  latam: "Latin America",
  mena: "Middle East & Africa",
} as const;
export type Region = keyof typeof REGIONS;

/** Seniority of the decision-maker being introduced. */
export const PERSONAS = {
  c_suite: "C-suite",
  vp: "VP",
  director: "Director / Head of",
  manager: "Manager",
} as const;
export type Persona = keyof typeof PERSONAS;

export const RELATIONSHIPS = {
  former_colleague: "Former colleague",
  current_colleague: "Current colleague",
  former_manager_or_report: "Former manager or direct report",
  client: "Client or former client",
  vendor: "Vendor or partner",
  board_or_advisor: "Board or advisory relationship",
  investor: "Investor relationship",
  community: "Industry community / peer group",
  personal: "Personal friend",
} as const;
export type Relationship = keyof typeof RELATIONSHIPS;
