import { and, eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const resource = requireResource(event);
  const itemId = uuidParam(event, "itemId");
  const values = await parseBody(event, resource.schema.partial());
  if (!Object.keys(values).length) throw createError({ statusCode: 400, message: "Tidak ada perubahan" });
  await checkReferences(resource, weddingId, values);
  const { table } = resource;
  const rows = await useDb().update(table).set(values)
    .where(and(eq(table.id, itemId), eq(table.weddingId, weddingId))).returning();
  const updated = (rows as unknown[])[0];
  if (!updated) throw notFound();
  return updated;
});
