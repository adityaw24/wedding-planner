import { and, eq } from "drizzle-orm";
import { invites, members } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const token = getRouterParam(event, "token") ?? "";
  return useDb().transaction(async (tx) => {
    // The row lock makes a link single-use even when two people open it at once.
    const [invite] = await tx.select().from(invites).where(validInvite(token)).for("update");
    if (!invite) throw invalidInvite();
    const { weddingId } = invite;
    const existing = await tx.query.members.findFirst({
      where: and(eq(members.weddingId, weddingId), eq(members.userId, user.id)),
    });
    // Existing members keep their role, and the link stays usable for the intended person.
    if (!existing) {
      await tx.insert(members).values({ weddingId, userId: user.id, role: invite.role });
      await tx.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, invite.id));
    }
    return { weddingId };
  });
});
