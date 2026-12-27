import { and, eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const { table } = requireResource(event);
  const rows = await useDb().delete(table)
    .where(and(eq(table.id, uuidParam(event, "itemId")), eq(table.weddingId, weddingId)))
    .returning({ id: table.id });
  if (!rows.length) throw notFound();
  return { ok: true };
});
