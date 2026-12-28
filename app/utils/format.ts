const rupiahFormat = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatRupiah = (value: number) => rupiahFormat.format(value);
export const formatDate = (value: string) => dateFormat.format(new Date(`${value}T00:00:00Z`));

const longDateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
export const formatLongDate = (value: string) => longDateFormat.format(new Date(`${value}T00:00:00Z`));

const monthFormat = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
/** Takes YYYY-MM. */
export const formatMonth = (value: string) => monthFormat.format(new Date(`${value}-01T00:00:00Z`));

export function countdown(days: number) {
  if (days === 0) return "Hari ini";
  return days > 0 ? `${days} hari lagi` : `${-days} hari lalu`;
}

export const toItems = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

/** People who said yes. The invitation reports how many; otherwise everyone invited counts. */
export const comingCount = (guest: { rsvp: string; rsvpCount: number | null; pax: number }) =>
  guest.rsvp === "yes" ? guest.rsvpCount || guest.pax : 0;

/** WhatsApp link for an Indonesian phone number. */
export function whatsappUrl(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}

/** Expected people by answer, for the RSVP bar. */
export function rsvpSegments(guests: { rsvp: string; rsvpCount: number | null; pax: number }[]) {
  const pax = (status: string) => guests.filter((g) => g.rsvp === status).reduce((sum, g) => sum + g.pax, 0);
  const segment = (label: string, value: number, tone: "strong" | "bad" | "rest") => ({ label, value, text: String(value), tone });
  return [
    segment("Hadir", guests.reduce((sum, g) => sum + comingCount(g), 0), "strong"),
    segment("Tidak hadir", pax("no"), "bad"),
    segment("Belum jawab", pax("pending"), "rest"),
  ];
}
