import { describe, expect, test } from "bun:test";
import { publicUrl } from "../shared/analytics";
import { summarizeBudget, summarizeGifts } from "../shared/budget";
import { buildChecklist, CHECKLIST_TEMPLATE } from "../shared/checklist";
import { csvToGuests, guestsToCsv, parseCsv, type GuestRow } from "../shared/csv";
import { addDays, daysBetween, today } from "../shared/dates";
import { reconcile, type LocalGuest, type RemoteGuest } from "../shared/invitation";
import { reminderEmail, verificationEmail } from "../server/utils/emails";
import { isPublicAddress } from "../server/utils/public-address";
import { buildReminder } from "../shared/reminders";
import { currentSlot } from "../shared/rundown";
import { safeNext } from "../shared/redirect";
import { guestSchema, vendorSchema } from "../shared/schemas";

const guest: GuestRow = { name: "Sari", groupName: null, side: "both", pax: 2, phone: "+62 812-3456", rsvp: "yes", notes: null };

describe("dates", () => {
  test("today follows Jakarta, not UTC", () => {
    expect(today(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
    expect(today(new Date("2026-12-31T16:30:00Z"))).toBe("2026-12-31");
  });
  test("adds and counts days across leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(daysBetween("2027-01-01", "2028-01-01")).toBe(365);
    expect(daysBetween("2027-01-02", "2027-01-01")).toBe(-1);
  });
});

test("checklist counts back from the date and never starts in the past", () => {
  const tasks = buildChecklist("2027-03-01", "2027-01-01");
  expect(tasks).toHaveLength(CHECKLIST_TEMPLATE.length);
  expect(tasks[0]!.dueDate).toBe("2027-01-01");
  expect(tasks.at(-1)!.dueDate).toBe("2027-02-28");
});

test("budget uses the actual price when known and counts only paid payments", () => {
  const summary = summarizeBudget(
    [{ id: "a", planned: 100, actual: 120 }, { id: "b", planned: 50, actual: null }, { id: "c", planned: 30, actual: 0 }],
    [{ budgetItemId: "a", amount: 40, paidOn: "2027-01-01" }, { budgetItemId: "a", amount: 80, paidOn: null }],
    [],
  );
  expect(summary).toEqual({ planned: 180, committed: 170, paid: 40, unpaid: 130 });
});

test("a category can be typed in, but not left empty or endless", () => {
  const parse = (category?: string) => vendorSchema.safeParse({ name: "A", category, status: "booked" });
  expect(parse("  Bulan madu ").data?.category).toBe("Bulan madu");
  for (const bad of [undefined, "", "   ", "x".repeat(41)]) expect(parse(bad).success).toBe(false);
});

test("the gift list adds to the budget, and bought gifts count as paid", () => {
  const gifts = [
    { price: 30, status: "packed" as const }, { price: 20, status: "bought" as const }, { price: 50, status: "planned" as const }, { price: null, status: "bought" as const },
  ];
  expect(summarizeGifts(gifts)).toEqual({ total: 100, paid: 50, count: 4, bought: 3, unpriced: 1 });
  expect(summarizeBudget([{ id: "a", planned: 200, actual: null }], [{ budgetItemId: "a", amount: 10, paidOn: "2027-01-01" }], gifts))
    .toEqual({ planned: 300, committed: 300, paid: 60, unpaid: 240 });
});

describe("csv", () => {
  test("parses quotes, line breaks in cells, semicolons and a BOM", () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n')).toEqual([["a", "b"], ['x, "y"', "1\n2"]]);
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  test("export then import returns the same guests", () => {
    const guests = [guest, { ...guest, name: 'Budi, "S.T."', notes: "=1+1", side: "bride" as const }];
    expect(csvToGuests(guestsToCsv(guests))).toEqual({ guests, errors: [] });
  });
  test("neutralizes spreadsheet formulas but leaves phone numbers alone", () => {
    const csv = guestsToCsv([{ ...guest, name: "=HYPERLINK(1)" }]);
    expect(csv).toContain("'=HYPERLINK(1)");
    expect(csv).toContain(",+62 812-3456,");
  });
  test("reports bad rows and keeps the good ones", () => {
    const result = csvToGuests("Nama,Jumlah,RSVP\nSari,2,Hadir\n,1,\nBudi,abc,\nTono,1,mungkin");
    expect(result.guests.map((g) => g.name)).toEqual(["Sari"]);
    expect(result.errors).toHaveLength(3);
  });
  test("needs a Nama column", () => {
    expect(csvToGuests("Name\nSari").errors).toHaveLength(1);
  });
});

test("next only accepts paths on this site", () => {
  expect(safeNext("/gabung/abc?x=1")).toBe("/gabung/abc?x=1");
  for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", undefined, ["/a"]]) {
    expect(safeNext(bad)).toBe("/");
  }
});

describe("schemas", () => {
  test("contract links must be http or https", () => {
    const vendor = { name: "A", category: "Venue", status: "booked" };
    expect(vendorSchema.safeParse({ ...vendor, contractUrl: "https://drive.google.com/x" }).success).toBe(true);
    expect(vendorSchema.safeParse({ ...vendor, contractUrl: "javascript:alert(1)" }).success).toBe(false);
  });
  test("a partial update only contains the fields that were sent", () => {
    expect(guestSchema.partial().parse({ pax: 3 })).toEqual({ pax: 3 });
  });
});

test("the current rundown item follows the clock", () => {
  const slots = [{ startTime: "08:00", endTime: "09:00" }, { startTime: "10:00", endTime: null }, { startTime: "22:00", endTime: "01:00" }];
  const at = (now: string) => currentSlot(slots, now);
  expect(["07:59", "08:00", "08:59", "09:00", "10:00", "21:59", "23:30"].map(at)).toEqual([-1, 0, 0, -1, 1, 1, 2]);
  expect(currentSlot([], "08:00")).toBe(-1);
});

describe("reminders", () => {
  const owner = { weddingId: "w1", weddingTitle: "Rani & Bayu", userId: "u1", role: "owner" as const };
  const viewer = { ...owner, userId: "u2", role: "viewer" as const };
  const now = "2027-01-10";
  const titles = (member: typeof owner | typeof viewer, items: Parameters<typeof buildReminder>[1]) =>
    buildReminder([member], items, now).flatMap((s) => s.groups.flatMap((g) => g.items));

  test("only sends on the chosen days", () => {
    for (const dueDate of ["2027-01-09", "2027-01-10", "2027-01-11", "2027-01-17"]) {
      expect(titles(owner, [{ weddingId: "w1", title: "A", dueDate }])).toEqual(["A"]);
    }
    for (const dueDate of ["2027-01-08", "2027-01-12", "2027-01-16", "2027-01-18"]) {
      expect(titles(owner, [{ weddingId: "w1", title: "A", dueDate }])).toEqual([]);
    }
  });
  test("assigned tasks go to the assignee, the rest to owner and editors", () => {
    const assigned = [{ weddingId: "w1", title: "A", dueDate: now, assigneeId: "u2" }];
    expect(titles(viewer, assigned)).toEqual(["A"]);
    expect(titles(owner, assigned)).toEqual([]);
    const unassigned = [{ weddingId: "w1", title: "A", dueDate: now, assigneeId: null }];
    expect(titles(viewer, unassigned)).toEqual([]);
    expect(titles(owner, unassigned)).toEqual(["A"]);
  });
  test("never includes another wedding", () => {
    expect(titles(owner, [{ weddingId: "w2", title: "A", dueDate: now }])).toEqual([]);
  });
});

describe("invitation", () => {
  const remote = (id: string, name: string, more: Partial<RemoteGuest> = {}): RemoteGuest => ({
    id, name, group: null, quota: 2, phone: null, rsvpStatus: null, rsvpCount: 0, checkedInCount: 0, ...more,
  });
  const local = (id: string, name: string, more: Partial<LocalGuest> = {}): LocalGuest => ({
    id, name, groupName: null, pax: 2, phone: null, invitationId: null, ...more,
  });
  const pairs = (result: ReturnType<typeof reconcile>) => [...result.links].map(([id, r]) => `${id}-${r.id}`);

  test("pairs by link, then id, then name", () => {
    const result = reconcile(
      [local("a", "Sari", { invitationId: "1" }), local("b", "Budi"), local("c", " tono  W ")],
      [remote("1", "Nama lain"), remote("b", "Budi"), remote("3", "Tono W")],
    );
    expect(pairs(result)).toEqual(["a-1", "b-b", "c-3"]);
  });
  test("does not guess when a name appears twice", () => {
    const result = reconcile([local("a", "Sari"), local("b", "Sari")], [remote("1", "Sari")]);
    expect(pairs(result)).toEqual([]);
    expect(result.onlyPlanner).toHaveLength(2);
    expect(result.onlyInvitation).toHaveLength(1);
  });
  test("reports real differences only", () => {
    const linked = { invitationId: "1", phone: "0812 3456 7890" };
    const same = remote("1", "Sari", { phone: "6281234567890", group: "Kantor" });
    expect(reconcile([local("a", "Sari", linked)], [same]).different).toHaveLength(0);
    expect(reconcile([local("a", "Sari", { ...linked, pax: 3 })], [same]).different).toHaveLength(1);
  });
  test("holds back groups larger than the invitation allows", () => {
    const result = reconcile([local("a", "Rombongan", { pax: 21 })], []);
    expect(result.onlyPlanner).toHaveLength(0);
    expect(result.tooLarge).toHaveLength(1);
  });
});

test("only public addresses may be contacted", () => {
  // Runs in Node, like production: Bun's BlockList is a separate implementation.
  const cases = {
    allowed: ["8.8.8.8", "172.66.147.243", "76.76.21.21", "2606:4700::1"],
    refused: [
      "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "255.255.255.255",
      "::1", "::", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "fd00::1", "fe80::1", "64:ff9b::7f00:1", "ff02::1",
    ],
  };
  for (const address of cases.allowed) expect(isPublicAddress(address), address).toBe(true);
  for (const address of cases.refused) expect(isPublicAddress(address), address).toBe(false);

  const script = `
    import { isPublicAddress } from ${JSON.stringify(new URL("../server/utils/public-address.ts", import.meta.url).href)};
    const cases = ${JSON.stringify(cases)};
    console.log(JSON.stringify([...cases.allowed.filter((a) => !isPublicAddress(a)), ...cases.refused.filter(isPublicAddress)]));`;
  const run = Bun.spawnSync(["node", "--input-type=module", "-e", script]);
  expect(JSON.parse(run.stdout.toString())).toEqual([]);
});

test("emails escape what people typed and carry the link in both versions", () => {
  const person = { origin: "https://x.test", name: "<img src=x>" };
  const link = "https://x.test/verifikasi?token=a&next=%2Fgabung%2Fb";
  const mail = verificationEmail(person, link);
  expect(mail.text).toContain(link);
  expect(mail.html).toContain(`href="${link.replace("&", "&amp;")}"`);
  expect(mail.html).not.toContain("<img src=x>");

  const reminder = reminderEmail(person, [{ weddingId: "w1", title: "Rani & <b>Bayu</b>", groups: [{ heading: "Hari ini", late: false, items: ["<script>x</script>"] }] }]);
  expect(reminder.html).not.toMatch(/<script|<b>/);
  expect(reminder.text).toContain("https://x.test/w/w1");
});

test("analytics never sees tokens, ids or query strings", () => {
  const at = (path: string) => publicUrl(`https://planner.example${path}`).replace("https://planner.example", "");
  expect(at("/")).toBe("/");
  expect(at("/masuk?next=/gabung/rahasia")).toBe("/masuk");
  expect(at("/reset-password?token=rahasia#x")).toBe("/reset-password");
  expect(at("/gabung/rahasia")).toBe("/gabung/[token]");
  expect(at("/rundown/rahasia")).toBe("/rundown/[token]");
  expect(at("/w/d3300000-0000-4000-8000-000000000001/tugas")).toBe("/w/[id]/tugas");
});
