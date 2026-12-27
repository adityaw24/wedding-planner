import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { INVITE_HEADER, isAllowedEmail } from "../../shared/signup";
import * as schema from "../db/schema";

/** New accounts need a listed email or a valid invite link. */
async function maySignUp(email: string, inviteToken: string | null | undefined) {
  if (isAllowedEmail(email, process.env.SIGNUP_ALLOWED_EMAILS)) return true;
  if (!inviteToken) return false;
  const [invite] = await useDb().select({ id: schema.invites.id }).from(schema.invites).where(validInvite(inviteToken));
  return Boolean(invite);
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
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      // Not awaited, so response time does not reveal whether the email is registered.
      sendResetPassword: async ({ user, token }) => {
        const link = `${baseURL}/reset-password?token=${encodeURIComponent(token)}`;
        waitUntil(
          sendMail(
            user.email,
            "Atur ulang password",
            `Halo ${user.name},\n\nBuka link ini untuk membuat password baru (berlaku 1 jam):\n${link}\n\nAbaikan email ini kalau kamu tidak memintanya.`,
          ).catch((err: unknown) => console.error("mail: reset email failed", err instanceof Error ? err.message : err)),
        );
      },
    },
    databaseHooks: {
      user: {
        create: {
          // Checked where users are created, so it also covers sign-in methods added later.
          before: async (user, ctx) => {
            if (await maySignUp(user.email, ctx?.headers?.get(INVITE_HEADER))) return;
            throw new APIError("FORBIDDEN", { code: "SIGNUP_CLOSED", message: "Sign-up needs an invite" });
          },
        },
      },
    },
    // Serverless instances do not share memory, so limits are counted in the database.
    rateLimit: { storage: "database" },
    advanced: { database: { generateId: "uuid" } },
  });
}

let auth: ReturnType<typeof create> | undefined;

export function useAuth() {
  return (auth ??= create());
}
