import { eq } from "drizzle-orm";
import { templateSchema } from "../../../../shared/schemas";
import { GIFT_TEMPLATE, RUNDOWN_TEMPLATE } from "../../../../shared/templates";
import { gifts, rundownItems, weddings } from "../../../db/schema";

/** Fills an empty list with common items. A list that already has items is left alone. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  const { list } = await parseBody(event, templateSchema);
  const table = list === "rundown" ? rundownItems : gifts;
  await useDb().transaction(async (tx) => {
    // The lock keeps a double click from adding everything twice.
    await tx.select({ id: weddings.id }).from(weddings).where(eq(weddings.id, weddingId)).for("update");
    if (await tx.$count(table, eq(table.weddingId, weddingId))) {
      throw createError({ statusCode: 409, message: "Daftar ini sudah ada isinya" });
    }
    if (list === "rundown") await tx.insert(rundownItems).values(RUNDOWN_TEMPLATE.map((item) => ({ ...item, weddingId })));
    else await tx.insert(gifts).values(GIFT_TEMPLATE.map((item) => ({ ...item, weddingId })));
  });
  setResponseStatus(event, 201);
  return { ok: true };
});
