import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import * as schema from "../db/schema";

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
    // Serverless instances do not share memory, so limits are counted in the database.
    rateLimit: { storage: "database" },
    advanced: { database: { generateId: "uuid" } },
  });
}

let auth: ReturnType<typeof create> | undefined;

export function useAuth() {
  return (auth ??= create());
}
