import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { clientContactSchema } from "@/lib/validation/case";
import {
  getAdvocateClientDetail,
  updateClientContact,
} from "@/services/clients/client.service";

interface RouteContext {
  params: Promise<{ clientId: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { clientId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const detail = await getAdvocateClientDetail(advocate.id, clientId);
    return ok(detail);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const { clientId } = await context.params;
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = clientContactSchema.partial().parse(body);
    const updated = await updateClientContact(advocate.id, clientId, input);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
