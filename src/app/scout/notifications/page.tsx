import { Suspense } from "react";
import { NotificationsList } from "@/components/dashboard/notifications";
import { PageHeader } from "@/components/layout/site-header";
import { PageSkeleton } from "@/components/ui/misc";

export const metadata = { title: "Notifications" };

export default function Notifications() {
  return (
    <div className="space-y-5">
      <PageHeader title="Notifications" description="Status changes on your introductions and payouts. Email delivery arrives with accounts." />
      <Suspense fallback={<PageSkeleton />}><NotificationsList audience="scout" /></Suspense>
    </div>
  );
}
