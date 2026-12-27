import { eq } from "drizzle-orm";
import { weddings } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "owner");
  await useDb().delete(weddings).where(eq(weddings.id, weddingId));
  return { ok: true };
});
