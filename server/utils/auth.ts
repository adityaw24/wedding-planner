import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { safeNext } from "../../shared/redirect";
import * as schema from "../db/schema";
import type { Email } from "./emails";

/** Not awaited by the request, so response time does not reveal whether an email is registered. */
function mailInBackground(to: string, email: Email) {
  // Demo accounts: this domain never exists, so sending would only bounce.
  if (to.endsWith(".invalid")) return;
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
    // Serverless instances do not share memory, so limits are counted in the database.
    // Anyone can sign up, so requests that send an email are also limited per hour and address.
    rateLimit: {
      // Explicit, because the default depends on NODE_ENV being set when the server starts.
      enabled: !import.meta.dev,
      storage: "database",
      customRules: {
        "/sign-up/email": { window: 3600, max: 20 },
        "/send-verification-email": { window: 3600, max: 20 },
        "/request-password-reset": { window: 3600, max: 20 },
      },
    },
    advanced: { database: { generateId: "uuid" } },
  });
}

let auth: ReturnType<typeof create> | undefined;

export function useAuth(): ReturnType<typeof create> {
  return (auth ??= create());
}
