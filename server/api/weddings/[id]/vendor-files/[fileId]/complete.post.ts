import { eq } from "drizzle-orm";
import { vendorFiles } from "../../../../../db/schema";

/** Shows the file once it has really arrived. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const file = await requireVendorFile(event, weddingId);
  if ((await storedSize(fileKey(file))) !== file.size) {
    await deleteStored([file]);
    await useDb().delete(vendorFiles).where(eq(vendorFiles.id, file.id));
    throw createError({ statusCode: 400, message: "File gagal terkirim. Coba upload lagi." });
  }
  await useDb().update(vendorFiles).set({ uploaded: true }).where(eq(vendorFiles.id, file.id));
  return { ok: true };
});
