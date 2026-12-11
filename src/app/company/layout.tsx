import { DashboardShell } from "@/components/layout/dashboard-shell";
import { demoIdentity } from "@/server/queries";

const nav = [
  { href: "/company", label: "Overview", exact: true },
  { href: "/company/campaigns/new", label: "Create campaign" },
  { href: "/company/campaigns", label: "Campaigns" },
  { href: "/company/inbox", label: "Introduction inbox" },
  { href: "/company/meetings", label: "Meetings" },
  { href: "/company/pipeline", label: "Sales pipeline" },
  { href: "/company/billing", label: "Spending & billing" },
  { href: "/company/analytics", label: "Analytics" },
  { href: "/company/team", label: "Team" },
  { href: "/company/settings", label: "Company settings" },
];

export default function CompanyLayout({ children }: LayoutProps<"/company">) {
  return <DashboardShell title="Company workspace" identity={demoIdentity.company} nav={nav}>{children}</DashboardShell>;
}
