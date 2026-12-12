import { requireApprovedAdvocate } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { clientContactSchema } from "@/lib/validation/case";
import {
  createClientContact,
  listAdvocateClients,
} from "@/services/clients/client.service";

export async function GET() {
  try {
    const advocate = await requireApprovedAdvocate();
    const data = await listAdvocateClients(advocate.id);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const advocate = await requireApprovedAdvocate();
    const body = await req.json();
    const input = clientContactSchema.parse(body);
    const contact = await createClientContact(advocate.id, input);
    return ok(contact, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
