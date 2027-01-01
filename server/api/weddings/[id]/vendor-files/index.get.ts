import { and, asc, eq } from "drizzle-orm";
import { vendorFiles } from "../../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "viewer");
  return useDb()
    .select({ id: vendorFiles.id, vendorId: vendorFiles.vendorId, name: vendorFiles.name, size: vendorFiles.size })
    .from(vendorFiles)
    .where(and(eq(vendorFiles.weddingId, weddingId), eq(vendorFiles.uploaded, true)))
    .orderBy(asc(vendorFiles.createdAt), asc(vendorFiles.id));
});
