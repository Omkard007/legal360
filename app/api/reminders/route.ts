import { z } from "zod";
import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import {
  reminderCreateSchema,
  reminderUpdateSchema,
} from "@/lib/validation/tracking";
import { processDueReminders } from "@/services/notifications/notification.service";
import {
  createReminder,
  deleteReminder,
  listUserReminders,
  updateReminder,
} from "@/services/tracking/reminder.service";

const patchBody = reminderUpdateSchema.extend({
  id: z.string().cuid(),
});

const deleteBody = z.object({
  id: z.string().cuid(),
});

export async function GET() {
  try {
    const advocate = await requireApprovedAdvocate();
    await processDueReminders(advocate.id);
    const items = await listUserReminders(advocate.id);
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = reminderCreateSchema.parse(body);
    const created = await createReminder(advocate.id, input);
    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = patchBody.parse(body);
    const updated = await updateReminder(input.id, advocate.id, input);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = deleteBody.parse(body);
    await deleteReminder(input.id, advocate.id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
