import { connectInvitationSchema } from "../../../../../shared/invitation";
import { invitationLinks } from "../../../../db/schema";

/** Saves the connection only after the invitation site has accepted the key. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "owner");
  const { url, key } = await parseBody(event, connectInvitationSchema);
  const origin = invitationOrigin(url);
  const found = await fetchInvitationGuests({ url: origin, key });
  const values = { url: origin, sealedKey: seal(key, weddingId) };
  await useDb().insert(invitationLinks).values({ weddingId, ...values })
    .onConflictDoUpdate({ target: invitationLinks.weddingId, set: values });
  return { guests: found.length };
});
