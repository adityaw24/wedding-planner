import type { Role } from "./constants";
import { addDays } from "./dates";

type Member = { weddingId: string; weddingTitle: string; userId: string; role: Role };
type Item = { weddingId: string; title: string; dueDate: string; assigneeId?: string | null };

export type ReminderSection = {
  weddingId: string;
  title: string;
  groups: { heading: string; late: boolean; items: string[] }[];
};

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

/** What one person should be reminded of, per wedding. Empty when nothing is due. */
export function buildReminder(memberships: Member[], items: Item[], today: string): ReminderSection[] {
  return memberships.flatMap((member) => {
    const mine = items.filter((item) => concerns(member, item));
    const groups = MOMENTS.flatMap(({ offset, heading }) => {
      const due = mine.filter((item) => item.dueDate === addDays(today, offset)).map((item) => item.title);
      return due.length ? [{ heading, late: offset < 0, items: due }] : [];
    });
    return groups.length ? [{ weddingId: member.weddingId, title: member.weddingTitle, groups }] : [];
  });
}
