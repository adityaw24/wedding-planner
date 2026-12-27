import type { Role } from "./constants";
import { addDays } from "./dates";

type Member = { weddingId: string; weddingTitle: string; userId: string; role: Role };
type Item = { weddingId: string; title: string; dueDate: string; assigneeId?: string | null };

/** Days from today to the due date, and the heading used in the email. */
const MOMENTS = [
  { offset: -1, heading: "Terlewat kemarin" },
  { offset: 0, heading: "Jatuh tempo hari ini" },
  { offset: 1, heading: "Jatuh tempo besok" },
  { offset: 7, heading: "Jatuh tempo 7 hari lagi" },
];

export const reminderDates = (today: string) => MOMENTS.map(({ offset }) => addDays(today, offset));

function concerns(member: Member, item: Item) {
  if (item.weddingId !== member.weddingId) return false;
  return item.assigneeId ? item.assigneeId === member.userId : member.role !== "viewer";
}

/** Email text for one person across all their weddings, or null when nothing is due. */
export function buildReminder(memberships: Member[], items: Item[], today: string, origin: string) {
  const sections = memberships.flatMap((member) => {
    const mine = items.filter((item) => concerns(member, item));
    const lines = MOMENTS.flatMap(({ offset, heading }) => {
      const due = mine.filter((item) => item.dueDate === addDays(today, offset));
      return due.length ? [`${heading}:`, ...due.map((item) => `- ${item.title}`), ""] : [];
    });
    return lines.length ? [member.weddingTitle, "", ...lines, `Buka: ${origin}/w/${member.weddingId}`, ""] : [];
  });
  if (!sections.length) return null;
  return [...sections, "Pengingat bisa dimatikan di halaman Pengaturan."].join("\n");
}
