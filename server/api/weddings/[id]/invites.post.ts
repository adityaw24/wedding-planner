import { inviteSchema } from "../../../../shared/schemas";
import { invites } from "../../../db/schema";

const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "owner");
  const { role } = await parseBody(event, inviteSchema);
  const token = createInviteToken();
  await useDb().insert(invites).values({
    weddingId, role, tokenHash: hashInviteToken(token), expiresAt: new Date(Date.now() + TTL_MS),
  });
  return { path: `/gabung/${token}` };
});
