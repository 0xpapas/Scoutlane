import { PageHeader } from "@/components/layout/site-header";
import { SettingsSections } from "@/components/dashboard/settings-placeholder";

export const metadata = { title: "Account settings" };

export default function Settings() {
  return (
    <div className="space-y-5">
      <PageHeader title="Account settings" description="These settings need sign-in, which arrives in the next milestone." />
      <SettingsSections sections={[
        { title: "Account", body: "Your sign-in and contact details.", items: ["Email address", "Sign-in methods", "Two-step verification", "Delete account"] },
        { title: "Payouts", body: "Where rewards are paid once live payments are approved.", items: ["Payout account (Stripe Connect)", "Tax information", "Payout history export"] },
        { title: "Notifications", body: "What we email you about.", items: ["Introduction status changes", "New matching campaigns", "Weekly summary"] },
        { title: "Privacy", body: "Your data and your prospects' data.", items: ["Download my data", "Prospect records I hold", "Employer policy confirmation"] },
      ]} />
    </div>
  );
}
