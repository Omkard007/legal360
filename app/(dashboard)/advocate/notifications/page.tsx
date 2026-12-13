import { requirePortalPageUser } from "@/lib/auth/page-guard";
import {
  listUserNotifications,
  processDueReminders,
} from "@/services/notifications/notification.service";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationsList } from "@/components/notifications/notifications-list";

export const dynamic = "force-dynamic";

export default async function AdvocateNotificationsPage() {
  const user = await requirePortalPageUser("ADVOCATE");
  await processDueReminders(user.id);
  const { items, unreadCount } = await listUserNotifications(user.id, {
    limit: 50,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Alerts"
        title="Notifications"
        description="Hearing reminders, deadline alerts, AI analysis completions, and client invitation updates."
      />
      <NotificationsList items={items} unreadCount={unreadCount} />
    </div>
  );
}
