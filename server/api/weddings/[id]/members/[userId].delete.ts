import { and, eq } from "drizzle-orm";
import { members, tasks } from "../../../../db/schema";

/** The owner can remove others; anyone else can only leave. */
export default defineEventHandler(async (event) => {
  const { user, weddingId, role } = await requireMember(event, "viewer");
  const userId = uuidParam(event, "userId");
  if (role === "owner" ? userId === user.id : userId !== user.id) {
    throw createError({
      statusCode: 403,
      message: role === "owner" ? "Pemilik tidak bisa keluar" : "Kamu tidak punya izin untuk ini",
    });
  }
  await useDb().transaction(async (tx) => {
    const removed = await tx.delete(members)
      .where(and(eq(members.weddingId, weddingId), eq(members.userId, userId))).returning();
    if (!removed.length) throw notFound();
    await tx.update(tasks).set({ assigneeId: null })
      .where(and(eq(tasks.weddingId, weddingId), eq(tasks.assigneeId, userId)));
  });
  return { ok: true };
});
