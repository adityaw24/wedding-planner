import { asc, eq } from "drizzle-orm";
import { members, user, weddings } from "../../../db/schema";

export default defineEventHandler(async (event) => {
  const { weddingId, role, reminders } = await requireMember(event, "viewer");
  const db = useDb();
  const [wedding, people] = await Promise.all([
    db.query.weddings.findFirst({ where: eq(weddings.id, weddingId) }),
    db.select({ userId: members.userId, name: user.name, email: user.email, role: members.role })
      .from(members)
      .innerJoin(user, eq(user.id, members.userId))
      .where(eq(members.weddingId, weddingId))
      .orderBy(asc(members.createdAt)),
  ]);
  if (!wedding) throw notFound();
  return { ...wedding, role, reminders, members: people };
});
