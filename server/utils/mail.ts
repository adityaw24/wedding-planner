import { createTransport } from "nodemailer";

/** SMTP is optional. Without it, no email goes out and a warning is logged. */
export async function sendMail(to: string, subject: string, text: string) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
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
  }).sendMail({ from: { name: "Wedding Planner", address: SMTP_FROM ?? SMTP_USER }, to, subject, text });
}
