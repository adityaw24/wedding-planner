import { and, eq } from "drizzle-orm";
import type { H3Event } from "h3";
import { vendorFiles } from "../db/schema";

export async function requireVendorFile(event: H3Event, weddingId: string) {
  const [file] = await useDb().select().from(vendorFiles)
    .where(and(eq(vendorFiles.id, uuidParam(event, "fileId")), eq(vendorFiles.weddingId, weddingId)));
  if (!file) throw notFound();
  return file;
}
