import { eq } from "drizzle-orm";
import { vendorFiles } from "../../../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const file = await requireVendorFile(event, weddingId);
  await deleteStored([file]);
  await useDb().delete(vendorFiles).where(eq(vendorFiles.id, file.id));
  return { ok: true };
});
