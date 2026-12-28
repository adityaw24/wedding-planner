import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { weddings } from "../../../db/schema";

/** Turns on the public rundown page. A new link replaces the old one. */
export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "editor");
  await useDb().update(weddings).set({ rundownToken: randomBytes(18).toString("base64url") }).where(eq(weddings.id, weddingId));
  return { ok: true };
});
