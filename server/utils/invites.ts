import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { invites } from "../db/schema";

export const createInviteToken = () => randomBytes(32).toString("base64url");
export const hashInviteToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Matches an invite that is unused and not expired. */
export const validInvite = (token: string) =>
  and(eq(invites.tokenHash, hashInviteToken(token)), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date()));

export const invalidInvite = () =>
  createError({ statusCode: 404, message: "Link undangan tidak berlaku atau sudah dipakai" });
