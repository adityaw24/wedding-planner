import { expect, test } from "@playwright/test";
import { createWedding, randomIp, signUp } from "./helpers";

test("the rundown is filled, edited, and shared without an account", async ({ browser, playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const page = await (await browser.newContext({ storageState: await request.storageState() })).newPage();
  await page.goto(`/w/${wedding}/rundown`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Isi dengan contoh" }).click();
  await expect(page.getByRole("heading", { name: "Akad nikah atau pemberkatan" })).toBeVisible();
  // Filling again must not add everything twice.
  expect((await request.post(`/api/weddings/${wedding}/template`, { data: { list: "rundown" } })).status()).toBe(409);

  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await page.getByRole("textbox", { name: "Acara" }).fill("Doa pagi");
  await page.getByLabel("Mulai").fill("04:00");
  await page.getByLabel("Penanggung jawab").fill("Om Budi");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Om Budi" })).toContainText("04.00");
  const items: { title: string }[] = await (await request.get(`/api/weddings/${wedding}/rundown`)).json();
  expect(items[0]!.title).toBe("Doa pagi");
  expect((await request.post(`/api/weddings/${wedding}/rundown`, { data: { title: "x", startTime: "25:00" } })).status()).toBe(400);

  await page.getByRole("button", { name: "Buat link" }).click();
  const link = await page.getByLabel("Link rundown").inputValue();
  // A vendor on the wedding day, without an account.
  const visitor = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  const phone = await visitor.newPage();
  await phone.clock.setFixedTime(new Date(2030, 5, 15, 8, 20));
  await phone.goto(link);
  await expect(phone.getByRole("listitem").filter({ hasText: "Sedang berlangsung" })).toContainText("Akad nikah atau pemberkatan");
  await expect(phone.getByRole("button", { name: /^(Ubah|Hapus)/ })).toHaveCount(0);
  const shared = await (await visitor.request.get(link.replace("/rundown/", "/api/rundown/"))).json();
  expect(Object.keys(shared).sort()).toEqual(["items", "title", "venue", "weddingDate"]);

  await page.getByRole("button", { name: "Matikan link" }).click();
  await page.getByRole("button", { name: "Matikan", exact: true }).click();
  await expect(page.getByRole("button", { name: "Buat link" })).toBeVisible();
  await phone.reload();
  await expect(phone.getByRole("heading", { name: "Link tidak berlaku" })).toBeVisible();
});

test("seserahan keeps status and total", async ({ browser, playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const page = await (await browser.newContext({ storageState: await request.storageState() })).newPage();
  await page.goto(`/w/${wedding}/seserahan`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Isi dengan contoh" }).click();
  await expect(page.getByRole("heading", { name: "Untuk mempelai pria" })).toBeVisible();
  await page.getByRole("button", { name: "Ubah Perhiasan" }).click();
  await page.getByLabel("Harga").fill("7500000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Rp 7.500.000").first()).toBeVisible();
  await page.getByRole("combobox", { name: "Status: Perhiasan" }).click();
  await page.getByRole("option", { name: "Sudah dibeli" }).click();
  await expect(page.getByRole("combobox", { name: "Status: Perhiasan" })).toHaveText("Sudah dibeli");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Status: Perhiasan" })).toHaveText("Sudah dibeli");
  // The list is part of the budget, without a budget line typed in by hand.
  await page.locator("[data-slot=body]:has(.sheet)").getByRole("link", { name: "Budget" }).first().click();
  const line = page.getByRole("row", { name: /Daftar seserahan/ });
  await expect(line).toContainText("1 dari 12 barang sudah dibeli, 11 belum ada harga");
  await expect(line.getByRole("cell", { name: "Rp 7.500.000", exact: true })).toHaveCount(2);
  await expect(line.getByRole("button")).toHaveCount(0);
  await expect(page.getByText("Seserahan mungkin terhitung dua kali")).toBeHidden();
  expect((await request.post(`/api/weddings/${wedding}/budget`, { data: { name: "Hantaran", category: "Seserahan", planned: 500_000 } })).status()).toBe(201);
  await page.reload();
  await expect(page.getByText("Seserahan mungkin terhitung dua kali")).toBeVisible();
  await expect(page.getByText("Rp 8.000.000").first()).toBeVisible();
  const url = await request.post(`/api/weddings/${wedding}/gifts`, { data: { name: "x", recipient: "bride", status: "planned", url: "javascript:alert(1)" } });
  expect(url.status()).toBe(400);
});
