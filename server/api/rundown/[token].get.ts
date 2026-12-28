import { asc, eq } from "drizzle-orm";
import { rundownItems, weddings } from "../../db/schema";

/** Public: anyone with the link can read the rundown, and nothing else of the wedding. */
export default defineEventHandler(async (event) => {
  const db = useDb();
  const [wedding] = await db
    .select({ id: weddings.id, title: weddings.title, weddingDate: weddings.weddingDate, venue: weddings.venue })
    .from(weddings)
    .where(eq(weddings.rundownToken, getRouterParam(event, "token") ?? ""));
  if (!wedding) throw notFound();
  const { id, ...details } = wedding;
  const items = await db
    .select({
      id: rundownItems.id, startTime: rundownItems.startTime, endTime: rundownItems.endTime, title: rundownItems.title,
      location: rundownItems.location, personInCharge: rundownItems.personInCharge, notes: rundownItems.notes,
    })
    .from(rundownItems)
    .where(eq(rundownItems.weddingId, id))
    .orderBy(asc(rundownItems.startTime), asc(rundownItems.createdAt), asc(rundownItems.id));
  return { ...details, items };
});
