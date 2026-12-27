import { and, eq } from "drizzle-orm";
import { reminderSchema } from "../../../../shared/schemas";
import { members } from "../../../db/schema";

/** Each member sets this for themselves. */
export default defineEventHandler(async (event) => {
  const { user, weddingId } = await requireMember(event, "viewer");
  const { enabled } = await parseBody(event, reminderSchema);
  await useDb().update(members).set({ reminders: enabled })
    .where(and(eq(members.weddingId, weddingId), eq(members.userId, user.id)));
  return { ok: true };
});
