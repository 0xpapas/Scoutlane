import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { relativeDays } from "@/lib/utils";
import { markNotificationsReadAction } from "@/server/actions";
import { getNotifications } from "@/server/queries";

export async function NotificationsList({ audience }: { audience: "scout" | "company" }) {
  const items = await getNotifications(audience);
  if (!items.length) return <EmptyState title="No notifications" />;
  const unread = items.filter((n) => !n.read).length;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-fg-muted">{unread} unread</p>
        {unread > 0 && (
          <form action={markNotificationsReadAction.bind(null, audience)}><Button size="sm" type="submit">Mark all as read</Button></form>
        )}
      </div>
      <Card>
        <ul className="divide-y">
          {items.map((n) => (
            <li key={n.id} className="flex gap-3 px-4 py-3">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-fg"}`} aria-label={n.read ? undefined : "Unread"} />
              <div className="min-w-0 flex-1">
                <Link href={n.href} className="text-[13px] font-medium hover:underline">{n.title}</Link>
                <p className="text-[12.5px] text-fg-muted">{n.body}</p>
              </div>
              <span className="shrink-0 text-[12px] text-fg-subtle">{relativeDays(n.at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
