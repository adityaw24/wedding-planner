import { eq } from "drizzle-orm";
import { guests, invitationLinks } from "../../../../db/schema";

/** Guests and RSVPs stay in both apps; only the connection goes away. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "owner");
  await useDb().transaction(async (tx) => {
    await tx.delete(invitationLinks).where(eq(invitationLinks.weddingId, weddingId));
    await tx.update(guests).set({ invitationId: null }).where(eq(guests.weddingId, weddingId));
  });
  return { ok: true };
});
