import { eq } from "drizzle-orm";
import { weddings } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  await useDb().update(weddings).set({ rundownToken: null }).where(eq(weddings.id, weddingId));
  return { ok: true };
});
