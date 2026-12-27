import { describe, expect, test } from "bun:test";
import { summarizeBudget } from "../shared/budget";
import { buildChecklist, CHECKLIST_TEMPLATE } from "../shared/checklist";
import { csvToGuests, guestsToCsv, parseCsv, type GuestRow } from "../shared/csv";
import { addDays, daysBetween, today } from "../shared/dates";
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
  );
  expect(summary).toEqual({ planned: 180, committed: 170, paid: 40, unpaid: 130 });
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
