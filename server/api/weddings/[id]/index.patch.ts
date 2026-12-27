import { and, eq, sql } from "drizzle-orm";
import { daysBetween } from "../../../../shared/dates";
import { updateWeddingSchema } from "../../../../shared/schemas";
import { tasks, weddings } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "owner");
  const { shiftTasks, ...values } = await parseBody(event, updateWeddingSchema);
  if (!Object.keys(values).length) return { ok: true };
  await useDb().transaction(async (tx) => {
    const [before] = await tx.select().from(weddings).where(eq(weddings.id, weddingId)).for("update");
    if (!before) throw notFound();
    await tx.update(weddings).set(values).where(eq(weddings.id, weddingId));
    const shift = values.weddingDate ? daysBetween(before.weddingDate, values.weddingDate) : 0;
    if (shiftTasks && shift) {
      await tx.update(tasks)
        .set({ dueDate: sql`${tasks.dueDate} + ${shift}::int` })
        .where(and(eq(tasks.weddingId, weddingId), eq(tasks.done, false)));
    }
  });
  return { ok: true };
});
