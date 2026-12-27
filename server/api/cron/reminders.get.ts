import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { today } from "../../../shared/dates";
import { buildReminder, reminderDates } from "../../../shared/reminders";
import { budgetItems, members, payments, reminderSends, tasks, user, weddings } from "../../db/schema";

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Called daily by Vercel Cron, which sends CRON_SECRET as a bearer token. */
export default defineEventHandler(async (event) => {
  const secret = process.env.CRON_SECRET;
  const given = getHeader(event, "authorization") ?? "";
  if (!secret || !timingSafeEqual(sha256(given), sha256(`Bearer ${secret}`))) {
    throw createError({ statusCode: 401, message: "Unauthorized" });
  }
  if (!mailConfigured()) throw createError({ statusCode: 503, message: "SMTP is not configured" });

  const db = useDb();
  const now = today();
  const dates = reminderDates(now);
  const [people, dueTasks, duePayments] = await Promise.all([
    db.select({
      weddingId: members.weddingId, weddingTitle: weddings.title, userId: members.userId,
      role: members.role, name: user.name, email: user.email,
    })
      .from(members)
      .innerJoin(weddings, eq(weddings.id, members.weddingId))
      .innerJoin(user, eq(user.id, members.userId))
      .where(eq(members.reminders, true)),
    db.select({ weddingId: tasks.weddingId, title: tasks.title, dueDate: tasks.dueDate, assigneeId: tasks.assigneeId })
      .from(tasks)
      .where(and(eq(tasks.done, false), inArray(tasks.dueDate, dates))),
    db.select({ weddingId: payments.weddingId, label: payments.label, item: budgetItems.name, amount: payments.amount, dueDate: payments.dueDate })
      .from(payments)
      .innerJoin(budgetItems, eq(budgetItems.id, payments.budgetItemId))
      .where(and(isNull(payments.paidOn), inArray(payments.dueDate, dates))),
  ]);
  const items = [
    ...dueTasks.map((t) => ({ ...t, dueDate: t.dueDate! })),
    ...duePayments.map((p) => ({
      weddingId: p.weddingId, dueDate: p.dueDate!,
      title: `Bayar ${p.item}, ${p.label}: Rp ${p.amount.toLocaleString("id-ID")}`,
    })),
  ];

  let sent = 0;
  let failed = 0;
  for (const memberships of Map.groupBy(people, (p) => p.userId).values()) {
    const { userId, name, email } = memberships[0]!;
    const text = buildReminder(memberships, items, now, process.env.BETTER_AUTH_URL ?? "");
    if (!text) continue;
    // Claim first: Vercel may run the same job twice.
    const claimed = await db.insert(reminderSends).values({ userId, sentOn: now }).onConflictDoNothing().returning();
    if (!claimed.length) continue;
    try {
      await sendMail(email, "Pengingat persiapan pernikahan", `Halo ${name},\n\n${text}`);
      sent++;
    } catch (error) {
      failed++;
      console.error("mail: reminder failed", error instanceof Error ? error.message : error);
      // Release the claim so another run today can try again.
      await db.delete(reminderSends).where(and(eq(reminderSends.userId, userId), eq(reminderSends.sentOn, now)));
    }
  }
  if (failed) setResponseStatus(event, 500);
  return { sent, failed };
});
