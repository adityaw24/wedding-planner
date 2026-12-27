import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { reconcile, remoteGuestSchema, toInvitation, toRsvp, type LocalGuest, type RemoteGuest } from "../../shared/invitation";
import { guests, invitationLinks } from "../db/schema";

const PATH = "/api/planner/guests";
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 5_000_000;
const CHUNK = 500;

/** For development and tests, where the invitation runs on localhost. */
const allowLocal = () => import.meta.dev || process.env.ALLOW_LOCAL_INVITATION === "true";

export function invitationOrigin(value: string) {
  const url = new URL(value);
  const isPublic = url.protocol === "https:" && !url.port && !isIP(url.hostname.replace(/^\[|\]$/g, ""));
  if (!isPublic && !allowLocal()) {
    throw createError({ statusCode: 400, message: "Alamat undangan harus domain publik dengan https" });
  }
  return url.origin;
}

const unreachable = (message: string) => createError({ statusCode: 502, message });
const inactive = () =>
  unreachable("Sambungan belum aktif di alamat itu. Pastikan undangan memakai versi terbaru dan PLANNER_API_KEY sudah diisi.");

type Connection = { url: string; key: string };

function call({ url, key }: Connection, method: "GET" | "POST", body?: object): Promise<unknown> {
  const target = new URL(PATH, invitationOrigin(url));
  const payload = body && JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const failed = (cause: unknown) => {
      console.warn("invitation: request failed", target.host, cause instanceof Error ? cause.message : cause);
      reject(unreachable("Undangan tidak bisa dihubungi. Cek alamatnya lalu coba lagi."));
    };
    const send = target.protocol === "https:" ? httpsRequest : httpRequest;
    // Redirects are not followed, so the key only ever goes to the address the owner entered.
    const request = send(target, {
      method,
      headers: {
        authorization: `Bearer ${key}`,
        accept: "application/json",
        ...(payload && { "content-type": "application/json", "content-length": Buffer.byteLength(payload) }),
      },
      // A fresh connection each time, so the address check always runs.
      agent: false,
      lookup: allowLocal() ? undefined : publicLookup,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }, (response) => {
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BYTES) response.destroy(new Error("too large"));
        else chunks.push(chunk);
      });
      response.on("error", failed);
      response.on("end", () => {
        if (response.statusCode === 401) return reject(unreachable("Kunci ditolak undangan. Pastikan nilainya sama di kedua aplikasi."));
        if (response.statusCode === 404) return reject(inactive());
        if (response.statusCode !== 200) return failed(`status ${response.statusCode}`);
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        } catch {
          // Next.js can answer with its "not found" page and status 200 when the route does not exist.
          reject(inactive());
        }
      });
    });
    request.on("error", failed);
    request.end(payload);
  });
}

export async function fetchInvitationGuests(connection: Connection): Promise<RemoteGuest[]> {
  const parsed = z.object({ guests: z.array(remoteGuestSchema) }).safeParse(await call(connection, "GET"));
  if (!parsed.success) throw unreachable("Jawaban dari undangan tidak dikenali.");
  return parsed.data.guests;
}

async function sendToInvitation(connection: Connection, rows: LocalGuest[]) {
  const all = rows.map((guest) => toInvitation(guest));
  for (let i = 0; i < all.length; i += CHUNK) await call(connection, "POST", { guests: all.slice(i, i + CHUNK) });
}

const loadGuests = (weddingId: string): Promise<LocalGuest[]> =>
  useDb().select({
    id: guests.id, name: guests.name, groupName: guests.groupName, pax: guests.pax, phone: guests.phone, invitationId: guests.invitationId,
  }).from(guests).where(eq(guests.weddingId, weddingId));

/** Stores links, RSVPs and check-ins. A guest who has not answered keeps the RSVP typed into the planner. */
async function store(weddingId: string, local: LocalGuest[], links: Map<string, RemoteGuest>) {
  const gone = local.filter((g) => g.invitationId && !links.has(g.id)).map((g) => g.id);
  const rows = [...links].map(([id, r]) => ({
    id, invitation_id: r.id, rsvp: toRsvp(r.rsvpStatus), rsvp_count: r.rsvpCount, checked_in_count: r.checkedInCount,
  }));
  await useDb().transaction(async (tx) => {
    if (gone.length) {
      await tx.update(guests).set({ invitationId: null }).where(and(eq(guests.weddingId, weddingId), inArray(guests.id, gone)));
    }
    if (rows.length) {
      await tx.execute(sql`
        update guests g set
          invitation_id = x.invitation_id,
          rsvp = coalesce(x.rsvp::rsvp_status, g.rsvp),
          rsvp_count = case when x.rsvp is null then g.rsvp_count else x.rsvp_count end,
          checked_in_count = x.checked_in_count
        from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
          as x(id uuid, invitation_id uuid, rsvp text, rsvp_count int, checked_in_count int)
        where g.id = x.id and g.wedding_id = ${weddingId}`);
    }
    await tx.update(invitationLinks).set({ syncedAt: new Date() }).where(eq(invitationLinks.weddingId, weddingId));
  });
}

type Options = { addToInvitation: boolean; addToPlanner: boolean; updateInvitation: boolean };

/** Always brings in RSVPs. Guests are only added or changed when an option asks for it. */
export async function syncInvitation(weddingId: string, options: Options) {
  const link = await useDb().query.invitationLinks.findFirst({ where: eq(invitationLinks.weddingId, weddingId) });
  if (!link) throw createError({ statusCode: 409, message: "Undangan belum disambungkan" });
  const connection = { url: link.url, key: unseal(link.sealedKey, weddingId) };

  let [local, remote] = await Promise.all([loadGuests(weddingId), fetchInvitationGuests(connection)]);
  let result = reconcile(local, remote);
  const outgoing = [
    ...(options.addToInvitation ? result.onlyPlanner.map((g) => ({ ...g, invitationId: g.id })) : []),
    ...(options.updateInvitation ? result.different.map((g) => ({ ...g, invitationId: result.links.get(g.id)!.id })) : []),
  ];
  const incoming = options.addToPlanner ? result.onlyInvitation : [];
  if (outgoing.length) await sendToInvitation(connection, outgoing);
  if (incoming.length) {
    await useDb().insert(guests).values(incoming.map((r) => ({
      weddingId, name: r.name, groupName: r.group, pax: r.quota, phone: r.phone, invitationId: r.id,
    }))).onConflictDoNothing();
  }
  if (outgoing.length || incoming.length) {
    [local, remote] = await Promise.all([loadGuests(weddingId), fetchInvitationGuests(connection)]);
    result = reconcile(local, remote);
  }
  await store(weddingId, local, result.links);
  return {
    linked: result.links.size,
    onlyPlanner: result.onlyPlanner.length,
    onlyInvitation: result.onlyInvitation.length,
    different: result.different.length,
    tooLarge: result.tooLarge.map((g) => g.name),
  };
}
