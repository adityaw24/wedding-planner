import { syncInvitationSchema } from "../../../../../shared/invitation";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  return syncInvitation(weddingId, await parseBody(event, syncInvitationSchema));
});
