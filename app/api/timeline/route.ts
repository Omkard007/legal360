import { z } from "zod";
import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import {
  timelineCreateSchema,
  timelineUpdateSchema,
} from "@/lib/validation/tracking";
import {
  createTimelineEvent,
  deleteTimelineEvent,
  listAdvocateTimelineEvents,
  updateTimelineEvent,
} from "@/services/tracking/timeline.service";

const patchBody = timelineUpdateSchema.extend({
  id: z.string().cuid(),
});

const deleteBody = z.object({
  id: z.string().cuid(),
});

export async function GET(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const { searchParams } = new URL(req.url);
    const items = await listAdvocateTimelineEvents(
      advocate.id,
      searchParams.get("caseId") || undefined
    );
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = timelineCreateSchema.parse(body);
    const created = await createTimelineEvent(advocate.id, input);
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
    const updated = await updateTimelineEvent(input.id, advocate.id, input);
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
    await deleteTimelineEvent(input.id, advocate.id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
