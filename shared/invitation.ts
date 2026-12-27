import { z } from "zod";
import type { RsvpStatus } from "./constants";

/** Limits of the invitation site. */
const MAX_QUOTA = 20;
const MAX_GROUP = 60;

/** What the invitation site sends for each guest. */
export const remoteGuestSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(120),
  group: z.string().max(80).nullable(),
  quota: z.number().int().min(1).max(50),
  phone: z.string().max(30).nullable(),
  rsvpStatus: z.enum(["attending", "declined"]).nullable(),
  rsvpCount: z.number().int().min(0).max(1000),
  checkedInCount: z.number().int().min(0).max(1000),
});
export type RemoteGuest = z.output<typeof remoteGuestSchema>;

export type LocalGuest = {
  id: string; name: string; groupName: string | null; pax: number; phone: string | null; invitationId: string | null;
};

export const connectInvitationSchema = z.object({
  url: z.url({ protocol: /^https?$/, error: "Isi dengan alamat lengkap, misalnya https://undangan.contoh.com" }).max(200),
  key: z.string().trim().min(32, "Kunci minimal 32 karakter").max(200),
});
export const syncInvitationSchema = z.object({
  addToInvitation: z.boolean(),
  addToPlanner: z.boolean(),
  updateInvitation: z.boolean(),
});

/** 0812, +62 812 and 62812 become 62812. Null when it is not a phone number. */
function normalizePhone(value: string | null) {
  if (!value) return null;
  const digits = value.replace(/\D/g, "").replace(/^0/, "62").replace(/^8/, value.trim().startsWith("+") ? "8" : "628");
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : null;
}

export const fitsInvitation = (guest: LocalGuest) => guest.pax <= MAX_QUOTA;

export const toInvitation = (guest: LocalGuest, id = guest.invitationId ?? guest.id) => ({
  id,
  name: guest.name,
  group: guest.groupName?.slice(0, MAX_GROUP).trim() || null,
  quota: guest.pax,
  phone: normalizePhone(guest.phone),
});

export const toRsvp = (status: RemoteGuest["rsvpStatus"]): RsvpStatus | null =>
  status === null ? null : status === "attending" ? "yes" : "no";

function differs(guest: LocalGuest, remote: RemoteGuest) {
  const wanted = toInvitation(guest);
  return (
    wanted.name !== remote.name || wanted.quota !== remote.quota ||
    // Empty here only means unknown, so it never counts as a change.
    (wanted.group !== null && wanted.group !== remote.group) ||
    (wanted.phone !== null && wanted.phone !== remote.phone)
  );
}

const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

function uniqueByName<T extends { name: string }>(rows: T[]) {
  const groups = Map.groupBy(rows, (row) => nameKey(row.name));
  return new Map([...groups].filter(([, same]) => same.length === 1).map(([key, same]) => [key, same[0]!]));
}

/**
 * Pairs planner guests with invitation guests: by stored link, then by id (guests the planner added),
 * then by name when exactly one unpaired guest on each side has it.
 */
export function reconcile(local: LocalGuest[], remote: RemoteGuest[]) {
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const taken = new Set<string>();
  const links = new Map<string, RemoteGuest>();
  const pair = (guest: LocalGuest, match: RemoteGuest | undefined) => {
    if (!match || taken.has(match.id) || links.has(guest.id)) return;
    links.set(guest.id, match);
    taken.add(match.id);
  };
  for (const guest of local) if (guest.invitationId) pair(guest, remoteById.get(guest.invitationId));
  for (const guest of local) pair(guest, remoteById.get(guest.id));
  const freeRemote = uniqueByName(remote.filter((r) => !taken.has(r.id)));
  for (const [key, guest] of uniqueByName(local.filter((g) => !links.has(g.id)))) pair(guest, freeRemote.get(key));

  const unpaired = local.filter((g) => !links.has(g.id));
  return {
    links,
    onlyPlanner: unpaired.filter(fitsInvitation),
    tooLarge: unpaired.filter((g) => !fitsInvitation(g)),
    onlyInvitation: remote.filter((r) => !taken.has(r.id)),
    different: local.filter((g) => links.has(g.id) && fitsInvitation(g) && differs(g, links.get(g.id)!)),
  };
}
