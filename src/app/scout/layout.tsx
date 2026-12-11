import { DashboardShell } from "@/components/layout/dashboard-shell";
import { brand } from "@/config/brand";
import { demoIdentity } from "@/server/queries";

const nav = [
  { href: "/scout", label: "Overview", exact: true },
  { href: "/scout/discover", label: "Discover campaigns" },
  { href: "/scout/saved", label: "Saved campaigns" },
  { href: "/scout/introductions", label: "My introductions" },
  { href: "/scout/earnings", label: "Earnings" },
  { href: "/scout/notifications", label: "Notifications" },
  { href: "/scout/profile", label: "Professional profile" },
  { href: "/scout/settings", label: "Account settings" },
];

export default function ScoutLayout({ children }: LayoutProps<"/scout">) {
  return <DashboardShell title={`${brand.scoutTerm} workspace`} identity={demoIdentity.scout} nav={nav}>{children}</DashboardShell>;
}
