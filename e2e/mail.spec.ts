import { expect, test } from "@playwright/test";
import { SMTPServer } from "smtp-server";
import { addDays, today } from "../shared/dates";
import { createWedding, password, signUp } from "./helpers";

// One fake mail server on a fixed port, so these run one after another.
test.describe.configure({ mode: "serial" });

const inbox: { to: string; body: string }[] = [];
const server = new SMTPServer({
  onAuth: (_auth, _session, done) => done(null, { user: "test" }),
  onData(stream, session, done) {
    let body = "";
    stream.on("data", (chunk) => { body += chunk; });
    stream.on("end", () => {
      // Quoted-printable wraps long lines and escapes "=". Other encodings must be left alone.
      const quoted = /^content-transfer-encoding: quoted-printable/im.test(body);
      const text = !quoted ? body : body.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
      for (const { address } of session.envelope.rcptTo) inbox.push({ to: address, body: text });
      done();
    });
  },
});
const mailTo = (email: string) => inbox.filter((mail) => mail.to === email);

test.beforeAll(() => new Promise<void>((resolve) => { server.listen(3125, "127.0.0.1", resolve); }));
test.afterAll(() => new Promise<void>((resolve) => { server.close(resolve); }));

test("reminders reach the right people once, and can be turned off", async ({ playwright, request }) => {
  expect((await request.get("/api/cron/reminders")).status()).toBe(401);
  expect((await request.get("/api/cron/reminders", { headers: { authorization: "Bearer salah" } })).status()).toBe(401);

  const [rani, muted] = await Promise.all([signUp(playwright, "Rani"), signUp(playwright, "Tanpa email")]);
  for (const person of [rani, muted]) {
    const base = `/api/weddings/${await createWedding(person.request)}`;
    const task = { category: "Venue", dueDate: addDays(today(), 1) };
    await person.request.post(`${base}/tasks`, { data: { ...task, title: "Bayar parkir venue" } });
    await person.request.post(`${base}/tasks`, { data: { ...task, title: "Sudah beres", done: true } });
    const item = await (await person.request.post(`${base}/budget`, { data: { name: "Dekor", category: "Dekorasi", planned: 5_000_000 } })).json();
    await person.request.post(`${base}/payments`, { data: { budgetItemId: item.id, label: "DP", amount: 1_500_000, dueDate: today() } });
    if (person === muted) {
      expect((await person.request.patch(`${base}/reminders`, { data: { enabled: false } })).status()).toBe(200);
      expect((await (await person.request.get(base)).json()).reminders).toBe(false);
    }
  }

  const headers = { authorization: "Bearer test-only-cron-secret" };
  const runs = await Promise.all([1, 2].map(() => request.get("/api/cron/reminders", { headers })));
  for (const run of runs) expect(run.status(), await run.text()).toBe(200);

  expect(mailTo(rani.email)).toHaveLength(1);
  const { body } = mailTo(rani.email)[0]!;
  expect(body).toContain("- Bayar parkir venue");
  expect(body).toContain("Bayar Dekor, DP: Rp 1.500.000");
  expect(body).not.toContain("Sudah beres");
  expect(mailTo(muted.email)).toHaveLength(0);
});

test("password reset email leads to a new password", async ({ playwright, page }) => {
  const { request, email } = await signUp(playwright, "Rani");
  await request.post("/api/auth/request-password-reset", { data: { email } });
  await expect.poll(() => mailTo(email).length).toBe(1);
  const link = /http:\S+reset-password\?token=\S+/.exec(mailTo(email)[0]!.body)![0];
  await page.goto(link);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Password baru", { exact: true }).fill("password-baru-2");
  await page.getByRole("button", { name: "Simpan password" }).click();
  await expect(page.getByText("Password sudah diganti.")).toBeVisible();
  const signIn = (value: string) => request.post("/api/auth/sign-in/email", { data: { email, password: value } });
  expect((await signIn(password)).status()).toBe(401);
  expect((await signIn("password-baru-2")).status()).toBe(200);
});
