import { eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const { weddingId } = await requireMember(event, "viewer");
  const { table, orderBy } = requireResource(event);
  return useDb().select().from(table).where(eq(table.weddingId, weddingId)).orderBy(...orderBy);
});
