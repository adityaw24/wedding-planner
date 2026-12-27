import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createWedding, password, randomIp, signUp } from "./helpers";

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
