import { and, asc, eq, sql } from "drizzle-orm";
import { guests, members, payments, tasks, vendors, weddings } from "../../db/schema";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const db = useDb();
  return db
    .select({
      id: weddings.id, title: weddings.title, weddingDate: weddings.weddingDate, venue: weddings.venue, role: members.role,
      totalBudget: weddings.totalBudget,
      tasks: db.$count(tasks, eq(tasks.weddingId, weddings.id)),
      tasksDone: db.$count(tasks, and(eq(tasks.weddingId, weddings.id), eq(tasks.done, true))),
      vendors: db.$count(vendors, eq(vendors.weddingId, weddings.id)),
      vendorsBooked: db.$count(vendors, and(eq(vendors.weddingId, weddings.id), eq(vendors.status, "booked"))),
      paid: sql`(select coalesce(sum(${payments.amount}), 0) from ${payments} where ${payments.weddingId} = ${weddings.id} and ${payments.paidOn} is not null)`.mapWith(Number),
      invited: sql`(select coalesce(sum(${guests.pax}), 0) from ${guests} where ${guests.weddingId} = ${weddings.id})`.mapWith(Number),
      // Same rule as comingCount in app/utils/format.ts.
      coming: sql`(select coalesce(sum(coalesce(nullif(${guests.rsvpCount}, 0), ${guests.pax})), 0) from ${guests} where ${guests.weddingId} = ${weddings.id} and ${guests.rsvp} = 'yes')`.mapWith(Number),
    })
    .from(members)
    .innerJoin(weddings, eq(weddings.id, members.weddingId))
    .where(eq(members.userId, user.id))
    .orderBy(asc(weddings.weddingDate));
});
