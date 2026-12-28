import { createHmac, randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { CHECKLIST_TEMPLATE } from "../../shared/checklist";
import { addDays, today } from "../../shared/dates";
import { DEMO_EMAIL } from "../../shared/demo";
import { GIFT_TEMPLATE, RUNDOWN_TEMPLATE } from "../../shared/templates";
import { account, budgetItems, gifts, guests, members, payments, rundownItems, session, tasks, user, vendors, weddings } from "../db/schema";

// Fixed ids, so an open demo page keeps working after the daily rebuild.
export const DEMO_WEDDING_ID = "d3300000-0000-4000-8000-000000000001";
const VISITOR = { id: "d3300000-0000-4000-8000-000000000010", name: "Pengunjung demo", email: DEMO_EMAIL };
// Shown as members only. They have no password, so nobody can sign in as them.
const BRIDE = { id: "d3300000-0000-4000-8000-000000000011", name: "Laras", email: "laras@wedding-planner.invalid" };
const GROOM = { id: "d3300000-0000-4000-8000-000000000012", name: "Dimas", email: "dimas@wedding-planner.invalid" };
const PEOPLE = [VISITOR, BRIDE, GROOM];

/** Never shown to anyone: visitors sign in through /api/demo. */
export const demoPassword = () => createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update("demo account").digest("base64url");

const MILLION = 1_000_000;
const VENDORS = [
  { name: "Pendopo Kencana", category: "Venue", status: "booked", contactName: "Bu Ratih", price: 35 * MILLION, notes: "Kapasitas 400 orang, parkir 80 mobil." },
  { name: "Dapur Melati", category: "Katering", status: "booked", contactName: "Pak Joko", price: 52 * MILLION, notes: "400 porsi, termasuk 4 gubukan." },
  { name: "Cahaya Foto", category: "Foto & video", status: "booked", contactName: "Reza", price: 14 * MILLION, notes: null },
  { name: "Sanggar Rias Ayu", category: "Busana & rias", status: "booked", contactName: "Bu Ayu", price: 12 * MILLION, notes: "Termasuk rias orang tua." },
  { name: "Janur Asri Dekorasi", category: "Dekorasi", status: "contacted", contactName: "Mas Bagus", price: 24 * MILLION, notes: "Menunggu desain pelaminan kedua." },
  { name: "Gamelan Laras Budaya", category: "Hiburan", status: "considering", contactName: null, price: 6 * MILLION, notes: null },
  { name: "Orkes Senja", category: "Hiburan", status: "rejected", contactName: null, price: 11 * MILLION, notes: "Tanggal sudah terisi." },
] as const;
// daysBefore: when each payment is due, counted back from the wedding.
const BUDGET = [
  { name: "Sewa pendopo", category: "Venue", planned: 35, actual: 35, vendor: "Pendopo Kencana", payments: [["DP 50%", 17.5, 300, true], ["Pelunasan", 17.5, 30, false]] },
  { name: "Katering 400 porsi", category: "Katering", planned: 50, actual: 52, vendor: "Dapur Melati", payments: [["DP 30%", 15.6, 270, true], ["Pelunasan", 36.4, 14, false]] },
  { name: "Dokumentasi", category: "Foto & video", planned: 15, actual: 14, vendor: "Cahaya Foto", payments: [["DP", 5, 240, true], ["Pelunasan", 9, 7, false]] },
  { name: "Rias dan busana", category: "Busana & rias", planned: 12, actual: 12, vendor: "Sanggar Rias Ayu", payments: [["DP", 4, 200, true], ["Pelunasan", 8, 14, false]] },
  { name: "Dekorasi", category: "Dekorasi", planned: 25, actual: null, vendor: null, payments: [] },
  { name: "Cincin", category: "Seserahan & cincin", planned: 10, actual: 9.5, vendor: null, payments: [["Lunas", 9.5, 160, true]] },
  { name: "Undangan dan suvenir", category: "Undangan & suvenir", planned: 8, actual: null, vendor: null, payments: [] },
] as const;
const GUESTS = [
  ["Keluarga Bapak Suryanto", "Keluarga", "bride", 6, "yes"], ["Keluarga Ibu Wahyuni", "Keluarga", "bride", 5, "yes"],
  ["Keluarga Bapak Hartono", "Keluarga", "groom", 6, "yes"], ["Keluarga Eyang Sastro", "Keluarga", "groom", 8, "yes"],
  ["Maya Anggraini", "Teman kuliah", "bride", 2, "yes"], ["Fajar Nugroho", "Teman kuliah", "groom", 2, "yes"],
  ["Tim Desain", "Teman kantor", "bride", 10, "pending"], ["Tim Operasional", "Teman kantor", "groom", 12, "yes"],
  ["Sinta Maharani", "Teman SMA", "bride", 2, "no"], ["Yoga Prasetya", "Teman SMA", "groom", 2, "pending"],
  ["Bapak RT dan keluarga", "Tetangga", "both", 3, "yes"], ["Warga Gang Kenanga", "Tetangga", "both", 20, "pending"],
  ["Nadia Putri", "Teman kuliah", "bride", 1, "yes"], ["Arif Wibowo", "Teman kantor", "groom", 2, "no"],
] as const;
const IN_CHARGE = ["Bu Ayu", "Mas Tono", "Pak Hartono", "Penghulu", "Reza", "Bu Ayu", "MC Dewi", "Pak Suryanto", "Pak Joko", "Reza", "Mbak Tika"];

/** Creates the demo, or rebuilds it when it is over a day old, so its dates always look current. */
export async function prepareDemo() {
  const db = useDb();
  const fresh = () => and(eq(weddings.id, DEMO_WEDDING_ID), gt(weddings.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));
  if (await db.$count(weddings, fresh())) return;
  const password = await hashPassword(demoPassword());
  const now = today();
  const weddingDate = addDays(now, 124);
  const weddingId = DEMO_WEDDING_ID;

  await db.transaction(async (tx) => {
    // Two visitors may arrive at once; the second one waits, then finds a fresh demo.
    await tx.execute(sql`select pg_advisory_xact_lock(3300001)`);
    if (await tx.$count(weddings, fresh())) return;

    // Someone may have signed up with one of these addresses before the demo existed.
    await tx.delete(user).where(and(inArray(user.email, PEOPLE.map((p) => p.email)), sql`${user.id} not in ${PEOPLE.map((p) => p.id)}`));
    await tx.insert(user).values(PEOPLE.map((p) => ({ ...p, emailVerified: true }))).onConflictDoNothing();
    await tx.delete(account).where(inArray(account.userId, PEOPLE.map((p) => p.id)));
    await tx.insert(account).values({ accountId: VISITOR.id, providerId: "credential", userId: VISITOR.id, password });
    await tx.delete(session).where(and(eq(session.userId, VISITOR.id), lt(session.expiresAt, new Date())));

    await tx.delete(weddings).where(eq(weddings.id, weddingId));
    await tx.insert(weddings).values({
      id: weddingId, title: "Laras & Dimas", weddingDate, venue: "Pendopo Kencana, Yogyakarta", totalBudget: 175 * MILLION,
      rundownToken: randomBytes(18).toString("base64url"),
    });
    await tx.insert(members).values([
      { weddingId, userId: BRIDE.id, role: "owner", reminders: false },
      { weddingId, userId: GROOM.id, role: "editor", reminders: false },
      { weddingId, userId: VISITOR.id, role: "viewer", reminders: false },
    ]);
    await tx.insert(tasks).values(CHECKLIST_TEMPLATE.map(({ daysBefore, title, category }, i) => {
      const dueDate = addDays(weddingDate, -daysBefore);
      // One task is late, as in real life.
      return { weddingId, title, category, dueDate, done: dueDate < now && daysBefore !== 150, assigneeId: i % 2 ? GROOM.id : BRIDE.id };
    }));
    const vendorIds = new Map((await tx.insert(vendors).values(VENDORS.map((v) => ({ ...v, weddingId }))).returning())
      .map((v) => [v.name, v.id]));
    for (const { vendor, payments: due, planned, actual, ...item } of BUDGET) {
      const [row] = await tx.insert(budgetItems).values({
        ...item, weddingId, planned: planned * MILLION, actual: actual && actual * MILLION, vendorId: vendor && vendorIds.get(vendor),
      }).returning({ id: budgetItems.id });
      if (due.length) {
        await tx.insert(payments).values(due.map(([label, amount, daysBefore, paid]) => {
          const dueDate = addDays(weddingDate, -daysBefore);
          return { weddingId, budgetItemId: row!.id, label, amount: amount * MILLION, dueDate, paidOn: paid ? dueDate : null };
        }));
      }
    }
    await tx.insert(guests).values(GUESTS.map(([name, groupName, side, pax, rsvp]) => ({ weddingId, name, groupName, side, pax, rsvp })));
    await tx.insert(rundownItems).values(RUNDOWN_TEMPLATE.map((r, i) => ({ ...r, weddingId, personInCharge: IN_CHARGE[i], location: i < 6 ? "Ruang utama" : "Pendopo" })));
    await tx.insert(gifts).values(GIFT_TEMPLATE.map((g, i) => ({
      ...g, weddingId, status: i < 4 ? "packed" as const : i < 8 ? "bought" as const : "planned" as const, price: i < 8 ? (4 + i) * 100_000 : null,
    })));
  });
}
