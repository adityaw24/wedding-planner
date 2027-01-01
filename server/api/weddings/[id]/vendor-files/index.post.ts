import { and, eq, lt, sql } from "drizzle-orm";
import { fileProblem, fileType, MAX_WEDDING_FILES, MAX_WEDDING_FILES_SIZE } from "../../../../../shared/files";
import { vendorFileSchema } from "../../../../../shared/schemas";
import { vendorFiles, vendors, weddings } from "../../../../db/schema";

/** Reserves room for a file and returns the link the browser uploads it to. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const { vendorId, name, size } = await parseBody(event, vendorFileSchema);
  const problem = fileProblem({ name, size });
  if (problem) throw createError({ statusCode: 400, message: problem });
  const type = fileType(name)!;
  const db = useDb();

  // Uploads that were started but never finished.
  const stale = await db.select({ id: vendorFiles.id, weddingId: vendorFiles.weddingId }).from(vendorFiles)
    .where(and(eq(vendorFiles.weddingId, weddingId), eq(vendorFiles.uploaded, false), lt(vendorFiles.createdAt, sql`now() - interval '1 hour'`)));
  await deleteStored(stale);
  for (const { id } of stale) await db.delete(vendorFiles).where(eq(vendorFiles.id, id));

  const file = await db.transaction(async (tx) => {
    // Files sent at the same moment are counted one after another.
    await tx.select({ id: weddings.id }).from(weddings).where(eq(weddings.id, weddingId)).for("update");
    const [vendor] = await tx.select({ id: vendors.id }).from(vendors).where(and(eq(vendors.id, vendorId), eq(vendors.weddingId, weddingId)));
    if (!vendor) throw notFound();
    const [used] = await tx.select({ count: sql<number>`count(*)::int`, size: sql<number>`coalesce(sum(${vendorFiles.size}), 0)::int` })
      .from(vendorFiles).where(eq(vendorFiles.weddingId, weddingId));
    if (used!.count >= MAX_WEDDING_FILES || used!.size + size > MAX_WEDDING_FILES_SIZE) {
      throw createError({ statusCode: 400, message: "Ruang file pernikahan ini penuh (maksimal 100 file, total 100 MB). Hapus file lama dulu." });
    }
    const [row] = await tx.insert(vendorFiles).values({ weddingId, vendorId, name, type, size }).returning();
    return row!;
  });
  setResponseStatus(event, 201);
  return { id: file.id, type, uploadUrl: await uploadLink(fileKey(file), type, size) };
});
