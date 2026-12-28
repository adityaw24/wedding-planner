import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { safeNext } from "../../shared/redirect";
import { INVITE_HEADER, isAllowedEmail } from "../../shared/signup";
import * as schema from "../db/schema";
import type { Email } from "./emails";

/** New accounts need a listed email or a valid invite link. */
async function maySignUp(email: string, inviteToken: string | null | undefined) {
  if (isAllowedEmail(email, process.env.SIGNUP_ALLOWED_EMAILS)) return true;
  if (!inviteToken) return false;
  const [invite] = await useDb().select({ id: schema.invites.id }).from(schema.invites).where(validInvite(inviteToken));
  return Boolean(invite);
}

/** Not awaited by the request, so response time does not reveal whether an email is registered. */
function mailInBackground(to: string, email: Email) {
  waitUntil(
    sendMail(to, email)
      .catch((err: unknown) => console.error(`mail: "${email.subject}" failed`, err instanceof Error ? err.message : err)),
  );
}

function create() {
  const baseURL = process.env.BETTER_AUTH_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!baseURL) throw new Error("BETTER_AUTH_URL is not set");
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");

  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(useDb(), { provider: "pg", schema, transaction: true }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      requireEmailVerification: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        const link = `${baseURL}/reset-password?token=${encodeURIComponent(token)}`;
        mailInBackground(user.email, resetPasswordEmail({ origin: baseURL, name: user.name }, link));
      },
      // The page answers the same way for a taken email, so the owner of that email is told here instead.
      onExistingUserSignUp: async ({ user }) => {
        if (user.emailVerified) {
          mailInBackground(user.email, existingAccountEmail({ origin: baseURL, name: user.name }));
        } else {
          waitUntil(useAuth().api.sendVerificationEmail({ body: { email: user.email, callbackURL: "/" } })
            .catch((err: unknown) => console.error("mail: verification failed", err instanceof Error ? err.message : err)));
        }
      },
    },
    emailVerification: {
      expiresIn: 24 * 60 * 60,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url, token }) => {
        // Our own page, so problems such as an expired link are explained there.
        const next = safeNext(new URL(url).searchParams.get("callbackURL"));
        const link = `${baseURL}/verifikasi?${new URLSearchParams({ token, ...(next !== "/" && { next }) })}`;
        mailInBackground(user.email, verificationEmail({ origin: baseURL, name: user.name }, link));
      },
    },
    hooks: {
      // Must run before the sign-up itself: with email verification on, Better Auth turns a refusal
      // from a database hook into a fake success. Add new sign-up methods here too.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        if (await maySignUp(String(ctx.body?.email ?? ""), ctx.headers?.get(INVITE_HEADER))) return;
        throw new APIError("FORBIDDEN", { code: "SIGNUP_CLOSED", message: "Sign-up needs an invite" });
      }),
    },
    // Serverless instances do not share memory, so limits are counted in the database.
    rateLimit: { storage: "database" },
    advanced: { database: { generateId: "uuid" } },
  });
}

let auth: ReturnType<typeof create> | undefined;

export function useAuth(): ReturnType<typeof create> {
  return (auth ??= create());
}
