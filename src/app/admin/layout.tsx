import { DashboardShell } from "@/components/layout/dashboard-shell";
import { demoIdentity } from "@/server/queries";

const nav = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/verification", label: "User verification" },
  { href: "/admin/companies", label: "Companies" },
  { href: "/admin/scouts", label: "Scouts" },
  { href: "/admin/campaigns", label: "Campaign moderation" },
  { href: "/admin/introductions", label: "Introductions" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/disputes", label: "Disputes & risk" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/settings", label: "Platform settings" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <DashboardShell title="Operations" identity={demoIdentity.admin} nav={nav}>{children}</DashboardShell>;
}
