import { and, eq } from "drizzle-orm";
import type { H3Event } from "h3";
import { z } from "zod";
import type { Role } from "../../shared/constants";
import { isDemoUser } from "../../shared/demo";
import { members } from "../db/schema";

const RANK: Record<Role, number> = { viewer: 0, editor: 1, owner: 2 };

export function notFound() {
  return createError({ statusCode: 404, message: "Data tidak ditemukan" });
}

export function demoReadOnly() {
  return createError({ statusCode: 403, message: "Akun demo hanya bisa melihat. Buat akun sendiri untuk mengubah data." });
}

export async function getUser(event: H3Event) {
  const result = await useAuth().api.getSession({ headers: event.headers });
  return result?.user ?? null;
}

export async function requireUser(event: H3Event) {
  const user = await getUser(event);
  if (!user) throw createError({ statusCode: 401, message: "Silakan masuk dulu" });
  if (isDemoUser(user) && event.method !== "GET" && event.method !== "HEAD") throw demoReadOnly();
  return user;
}

export function uuidParam(event: H3Event, name: string) {
  const parsed = z.uuid().safeParse(getRouterParam(event, name));
  if (!parsed.success) throw notFound();
  return parsed.data;
}

/**
 * Every /api/weddings/[id] handler must call this first. Non-members get 404,
 * so they cannot tell whether a wedding exists.
 */
export async function requireMember(event: H3Event, minimum: Role) {
  const user = await requireUser(event);
  const weddingId = uuidParam(event, "id");
  const member = await useDb().query.members.findFirst({
    where: and(eq(members.weddingId, weddingId), eq(members.userId, user.id)),
  });
  if (!member) throw notFound();
  if (RANK[member.role] < RANK[minimum]) {
    throw createError({ statusCode: 403, message: "Kamu tidak punya izin untuk ini" });
  }
  return { user, weddingId, role: member.role, reminders: member.reminders };
}

export async function parseBody<T extends z.ZodType>(event: H3Event, schema: T): Promise<z.output<T>> {
  const parsed = schema.safeParse(await readBody(event));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw createError({ statusCode: 400, message: `${issue?.path.join(".") || "Data"}: ${issue?.message}` });
  }
  return parsed.data;
}
