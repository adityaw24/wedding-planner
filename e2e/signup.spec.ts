import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createWedding, linkIn, mailTo, password, randomIp, signUp } from "./helpers";

test("without an invite, sign-up is refused; with one, the guest can join", async ({ browser, playwright }) => {
  const owner = await signUp(playwright, "Pemilik");
  const wedding = await createWedding(owner.request);
  const { path } = await (await owner.request.post(`/api/weddings/${wedding}/invites`, { data: { role: "editor" } })).json();

  const page = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } })).newPage();
  const email = `${randomUUID()}@uninvited.test`;
  const fill = async () => {
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Nama").fill("Bayu");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Buat akun" }).click();
  };

  await page.goto("/daftar");
  await fill();
  await expect(page.getByText(/hanya bisa dibuat lewat link undangan/)).toBeVisible();
  await page.goto("/daftar?next=/gabung/token-palsu");
  await fill();
  await expect(page.getByText(/hanya bisa dibuat lewat link undangan/)).toBeVisible();

  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Buat akun" }).click();
  await fill();
  await expect(page.getByRole("heading", { name: "Cek email kamu" })).toBeVisible();
  // The link leads back to the invite.
  await page.goto(await linkIn(email, "verifikasi"));
  await page.getByRole("button", { name: "Gabung sebagai Bayu" }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${wedding}$`));

  await page.goto(`/w/${wedding}/pengaturan`);
  await page.waitForLoadState("networkidle");
  const reminders = page.getByRole("switch", { name: "Kirim pengingat ke email saya" });
  await expect(reminders).toBeChecked();
  await reminders.click();
  await expect(reminders).not.toBeChecked();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(reminders).not.toBeChecked();
});

test("an account only works after its email is verified", async ({ page, playwright }) => {
  const request = await playwright.request.newContext({
    baseURL: "http://localhost:3100", extraHTTPHeaders: { "x-forwarded-for": randomIp(), origin: "http://localhost:3100" },
  });
  const email = `${randomUUID()}@example.com`;
  const register = (secret: string) => request.post("/api/auth/sign-up/email", { data: { name: "Rani", email, password: secret } });
  const signIn = (secret: string) => request.post("/api/auth/sign-in/email", { data: { email, password: secret } });
  expect((await register(password)).status()).toBe(200);
  expect((await request.get("/api/weddings")).status()).toBe(401);
  expect((await signIn(password)).status()).toBe(403);

  // Signing up again sends another link, but does not change the password.
  expect((await register("password-orang-lain")).status()).toBe(200);
  await expect.poll(async () => (await mailTo(email, "Verifikasi")).length).toBe(2);

  await page.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
  await page.goto("/verifikasi?token=salah");
  await expect(page.getByRole("heading", { name: "Link tidak berlaku" })).toBeVisible();
  await page.getByRole("link", { name: "Ke halaman masuk" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Email belum diverifikasi" })).toBeVisible();
  await page.getByRole("button", { name: "Kirim ulang email" }).click();
  await expect(page.getByRole("button", { name: "Email sudah dikirim ulang" })).toBeDisabled();
  await expect.poll(async () => (await mailTo(email, "Verifikasi")).length).toBe(3);

  const link = await linkIn(email, "verifikasi");
  // Fetching the link without running the page, as mail scanners do, changes nothing.
  await request.get(link);
  expect((await signIn(password)).status()).toBe(403);
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Pernikahan" })).toBeVisible();

  // Once verified, the owner is told about new sign-up attempts, and the old password still applies.
  const other = await playwright.request.newContext({
    baseURL: "http://localhost:3100", extraHTTPHeaders: { "x-forwarded-for": randomIp(), origin: "http://localhost:3100" },
  });
  const attempt = await other.post("/api/auth/sign-up/email", { data: { name: "X", email, password: "password-orang-lain" } });
  expect((await attempt.json()).token).toBeNull();
  await expect.poll(async () => (await mailTo(email, "Kamu sudah punya akun")).length).toBe(1);
  expect((await other.post("/api/auth/sign-in/email", { data: { email, password: "password-orang-lain" } })).status()).toBe(401);
  expect((await other.post("/api/auth/sign-in/email", { data: { email, password } })).status()).toBe(200);
});
