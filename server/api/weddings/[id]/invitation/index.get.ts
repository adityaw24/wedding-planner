import { eq } from "drizzle-orm";
import { invitationLinks } from "../../../../db/schema";

/** Never returns the key. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "viewer");
  const link = await useDb().query.invitationLinks.findFirst({ where: eq(invitationLinks.weddingId, weddingId) });
  return { connected: Boolean(link), url: link?.url ?? null, syncedAt: link?.syncedAt ?? null };
});
