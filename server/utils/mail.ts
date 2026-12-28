import { createTransport } from "nodemailer";
import type { Email } from "./emails";

export function mailConfigured() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
}

/** SMTP is optional. Without it, no email goes out and a warning is logged. */
export async function sendMail(to: string, { subject, text, html }: Email) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!mailConfigured()) {
    console.warn(`mail: SMTP is not configured, "${subject}" was not sent`);
    // Lets you follow the link while developing. Never log it in production.
    if (import.meta.dev) console.info(text);
    return;
  }
  const port = Number(process.env.SMTP_PORT ?? 465);
  await createTransport({
    host: SMTP_HOST,
    port,
    // 465 is implicit TLS; other ports must upgrade with STARTTLS.
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  }).sendMail({ from: { name: "Wedding Planner", address: SMTP_FROM || SMTP_USER! }, to, subject, text, html });
}
