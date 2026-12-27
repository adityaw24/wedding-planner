import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createWedding, password, randomIp, signUp } from "./helpers";

test("sign up, create a wedding, then manage tasks, budget and guests", async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => { if (/hydration/i.test(message.text())) problems.push(message.text()); });

  await page.goto("/");
  await expect(page).toHaveURL(/\/masuk/);
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Buat akun" }).click();
  await page.getByLabel("Nama").fill("Rani");
  await page.getByLabel("Email").fill(`${randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Buat akun" }).click();

  await expect(page.getByRole("heading", { name: "Pernikahan" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Buat pernikahan" }).click();
  await page.getByLabel("Nama pernikahan").fill("Rani & Bayu");
  await page.getByLabel("Tanggal").fill("2030-06-15");
  await page.getByLabel("Total anggaran").fill("100000000");
  await expect(page.getByLabel("Total anggaran")).toHaveValue("100.000.000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/hari lagi/)).toBeVisible();
  await expect(page.getByText("0 dari 23")).toBeVisible();

  await page.getByRole("link", { name: "Tugas", exact: true }).click();
  await page.getByRole("checkbox", { name: "Selesai: Survei dan booking venue" }).click();
  await expect(page.getByRole("heading", { name: "Selesai (1)" })).toBeVisible();

  await page.getByRole("link", { name: "Budget", exact: true }).click();
  await page.getByRole("button", { name: "Tambah pos" }).click();
  await page.getByLabel("Nama pos").fill("Katering 500 porsi");
  await page.getByRole("combobox", { name: "Kategori" }).click();
  await page.getByRole("option", { name: "Katering" }).click();
  await page.getByLabel("Rencana").fill("120000000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/melebihi anggaran/)).toContainText("20.000.000");

  await page.getByRole("link", { name: "Tamu", exact: true }).click();
  await page.getByLabel("File CSV tamu").setInputFiles({
    name: "tamu.csv", mimeType: "text/csv", buffer: Buffer.from("Nama;Jumlah;RSVP\nSari;2;Hadir\nBudi;x;\n"),
  });
  await expect(page.getByText(/Data ke-2/)).toBeVisible();
  await page.getByRole("button", { name: "Tambahkan" }).click();
  await expect(page.getByRole("cell", { name: "Sari", exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("cell", { name: "Sari", exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Hapus Sari" }).click();
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByRole("cell", { name: "Sari", exact: true })).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("pages fit a phone screen", async ({ browser, playwright }, info) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request, true);
  await request.post(`/api/weddings/${wedding}/guests`, { data: { name: "Keluarga Besar Pak Hendra", side: "bride", pax: 6, rsvp: "yes", phone: "081234567890" } });
  await request.post(`/api/weddings/${wedding}/vendors`, { data: { name: "Dapur Nusantara", category: "Katering", status: "booked", price: 45_000_000 } });
  await request.post(`/api/weddings/${wedding}/budget`, { data: { name: "Katering 500 porsi", category: "Katering", planned: 45_000_000 } });
  const storageState = await request.storageState();
  for (const [size, viewport] of Object.entries({ phone: { width: 375, height: 740 }, desktop: { width: 1280, height: 800 } })) {
    const page = await (await browser.newContext({ storageState, viewport })).newPage();
    for (const path of ["", "/tugas", "/budget", "/vendor", "/tamu", "/pengaturan"]) {
      await page.goto(`/w/${wedding}${path}`);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${size} ${path}`).toBeLessThanOrEqual(0);
      await page.screenshot({ path: info.outputPath(`${size}-${path.slice(1) || "ringkasan"}.png`) });
    }
  }
});
