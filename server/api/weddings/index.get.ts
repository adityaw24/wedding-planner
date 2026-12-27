import { asc, eq } from "drizzle-orm";
import { members, weddings } from "../../db/schema";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  return useDb()
    .select({ id: weddings.id, title: weddings.title, weddingDate: weddings.weddingDate, venue: weddings.venue, role: members.role })
    .from(members)
    .innerJoin(weddings, eq(weddings.id, members.weddingId))
    .where(eq(members.userId, user.id))
    .orderBy(asc(weddings.weddingDate));
});
