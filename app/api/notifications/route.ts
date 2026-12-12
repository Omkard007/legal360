import { z } from "zod";
import { requireActiveAccount } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  processDueReminders,
} from "@/services/notifications/notification.service";

const markSchema = z.object({
  notificationId: z.string().cuid().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(req: Request) {
  try {
    const user = await requireActiveAccount();
    if (user.role === "ADVOCATE") {
      await processDueReminders(user.id);
    }

    const { searchParams } = new URL(req.url);
    const unreadOnly = searchParams.get("unreadOnly") === "true";
    const data = await listUserNotifications(user.id, { unreadOnly });
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireActiveAccount();
    const body = await req.json();
    const input = markSchema.parse(body);

    if (input.markAll) {
      await markAllNotificationsRead(user.id);
    } else if (input.notificationId) {
      await markNotificationRead(user.id, input.notificationId);
    }

    const data = await listUserNotifications(user.id);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
