import { expect, test } from "@playwright/test";
import { addDays, today } from "../shared/dates";
import { createWedding, linkIn, mailTo, password, signUp } from "./helpers";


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

  const [body, ...more] = await mailTo(rani.email, "Pengingat");
  expect(more).toHaveLength(0);
  expect(body).toContain("- Bayar parkir venue");
  expect(body).toContain("Bayar Dekor, DP: Rp 1.500.000");
  expect(body).not.toContain("Sudah beres");
  expect(await mailTo(muted.email, "Pengingat")).toHaveLength(0);
});

test("password reset email leads to a new password", async ({ playwright, page }) => {
  const { request, email } = await signUp(playwright, "Rani");
  await request.post("/api/auth/request-password-reset", { data: { email } });
  const link = await linkIn(email, "reset-password");
  const inbox: { to: string; subject: string; html: string }[] = await (await fetch("http://127.0.0.1:3126")).json();
  const { html } = inbox.find((mail) => mail.to === email && mail.subject === "Atur ulang password")!;
  expect(html).toContain(`href="${link.replaceAll("&", "&amp;")}"`);
  const image = await request.get(/<img src="([^"]+)"/.exec(html)![1]!);
  expect(image.headers()["content-type"]).toBe("image/png");
  await page.goto(link);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Password baru", { exact: true }).fill("password-baru-2");
  await page.getByRole("button", { name: "Simpan password" }).click();
  await expect(page.getByText("Password sudah diganti.")).toBeVisible();
  const signIn = (value: string) => request.post("/api/auth/sign-in/email", { data: { email, password: value } });
  expect((await signIn(password)).status()).toBe(401);
  expect((await signIn("password-baru-2")).status()).toBe(200);
});
