import { and, eq } from "drizzle-orm";
import { vendorFiles, vendors } from "../../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const { table } = requireResource(event);
  const itemId = uuidParam(event, "itemId");
  if (table === vendors) {
    await deleteStored(await useDb().select({ id: vendorFiles.id, weddingId: vendorFiles.weddingId }).from(vendorFiles)
      .where(and(eq(vendorFiles.vendorId, itemId), eq(vendorFiles.weddingId, weddingId))));
  }
  const rows = await useDb().delete(table)
    .where(and(eq(table.id, itemId), eq(table.weddingId, weddingId)))
    .returning({ id: table.id });
  if (!rows.length) throw notFound();
  return { ok: true };
});
