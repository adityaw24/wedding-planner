import { eq } from "drizzle-orm";
import { vendorFiles, weddings } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "owner");
  await deleteStored(await useDb().select({ id: vendorFiles.id, weddingId: vendorFiles.weddingId }).from(vendorFiles).where(eq(vendorFiles.weddingId, weddingId)));
  await useDb().delete(weddings).where(eq(weddings.id, weddingId));
  return { ok: true };
});
