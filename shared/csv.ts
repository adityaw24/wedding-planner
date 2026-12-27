import { GUEST_SIDE_LABELS, RSVP_LABELS, type GuestSide, type RsvpStatus } from "./constants";

/** RFC 4180 parser. Also accepts semicolons, which Excel uses with Indonesian settings. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === delimiter) { row.push(cell); cell = ""; }
    else if (char === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += char;
  }
  if (cell !== "" || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function escapeCell(value: string) {
  // Spreadsheets run cells that start with these as formulas. Plain phone numbers are safe.
  const isPhone = /^\+?\d[\d\s-]*$/.test(value);
  const safe = !isPhone && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",;\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export type GuestRow = {
  name: string; groupName: string | null; side: GuestSide; pax: number;
  phone: string | null; rsvp: RsvpStatus; notes: string | null;
};

const HEADERS = ["Nama", "Grup", "Pihak", "Jumlah", "Telepon", "RSVP", "Catatan"];

export function guestsToCsv(guests: GuestRow[]) {
  const rows = guests.map((g) => [
    g.name, g.groupName ?? "", GUEST_SIDE_LABELS[g.side], String(g.pax), g.phone ?? "", RSVP_LABELS[g.rsvp], g.notes ?? "",
  ]);
  return `\uFEFF${[HEADERS, ...rows].map((r) => r.map(escapeCell).join(",")).join("\r\n")}\r\n`;
}

function keyByLabel<K extends string>(labels: Record<K, string>, value: string): K | undefined {
  const wanted = value.trim().toLowerCase();
  return (Object.keys(labels) as K[]).find((k) => k === wanted || labels[k].toLowerCase() === wanted);
}

/** Only the "Nama" column is required. Bad rows are reported by line, not silently dropped. */
export function csvToGuests(input: string): { guests: GuestRow[]; errors: string[] } {
  const [header, ...rows] = parseCsv(input);
  const columns = (header ?? []).map((h) => h.trim().toLowerCase());
  if (!columns.includes("nama")) return { guests: [], errors: ['Kolom "Nama" tidak ditemukan di baris pertama.'] };

  const guests: GuestRow[] = [];
  const errors: string[] = [];
  rows.forEach((row, index) => {
    const get = (column: string) => {
      const at = columns.indexOf(column);
      return at < 0 ? "" : (row[at] ?? "").trim().replace(/^'(?=[=+\-@])/, "");
    };
    const problem = (message: string) => errors.push(`Data ke-${index + 1}: ${message}`);
    const name = get("nama");
    if (!name) return problem("nama kosong.");
    const pax = get("jumlah") === "" ? 1 : Number(get("jumlah"));
    if (!Number.isInteger(pax) || pax < 1 || pax > 50) return problem("jumlah harus angka 1 sampai 50.");
    const side = get("pihak") ? keyByLabel(GUEST_SIDE_LABELS, get("pihak")) : "both";
    if (!side) return problem(`pihak "${get("pihak")}" tidak dikenal.`);
    const rsvp = get("rsvp") ? keyByLabel(RSVP_LABELS, get("rsvp")) : "pending";
    if (!rsvp) return problem(`RSVP "${get("rsvp")}" tidak dikenal.`);
    guests.push({
      name, side, pax, rsvp, groupName: get("grup") || null, phone: get("telepon") || null, notes: get("catatan") || null,
    });
  });
  return { guests, errors };
}
