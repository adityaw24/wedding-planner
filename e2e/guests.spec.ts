import { expect, test } from "@playwright/test";
import { createWedding, signUp } from "./helpers";

test("guests can be filtered by side and group, and are split into pages", async ({ browser, playwright }, info) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const base = `/api/weddings/${wedding}`;
  const guest = (name: string, side: string, groupName: string | null) => ({ name, side, groupName, pax: 2, phone: null, rsvp: "pending", notes: null });
  const guests = [
    ...Array.from({ length: 26 }, (_, i) => guest(`Kantor ${i + 1}`, "bride", i % 2 ? "Teman kantor" : "teman Kantor ")),
    ...Array.from({ length: 30 }, (_, i) => guest(`Keluarga ${i + 1}`, "groom", "Keluarga")),
    guest("Pak RT", "both", null),
  ];
  expect((await request.post(`${base}/guests-import`, { data: { guests } })).status()).toBe(200);

  const context = await browser.newContext({ storageState: await request.storageState(), viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();
  await page.goto(`/w/${wedding}/tamu`);
  await page.waitForLoadState("networkidle");
  const rows = page.locator("tbody tr");
  const pages = page.getByRole("navigation", { name: "Halaman daftar tamu" });
  const choose = async (filter: string, option: string) => {
    await page.getByRole("combobox", { name: filter }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  };

  await expect(page.getByText("57 tamu, 114 orang")).toBeVisible();
  await expect(rows).toHaveCount(10);
  // Every guest is on exactly one page.
  const seen = await rows.getByRole("button", { name: /^Hapus / }).evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));
  await page.screenshot({ path: info.outputPath("tamu-filter.png") });
  for (const [number, count] of [[2, 10], [3, 10], [4, 10], [5, 10], [6, 7]] as const) {
    await pages.getByRole("button", { name: `Halaman ${number}`, exact: true }).click();
    await expect(rows).toHaveCount(count);
    await expect(page.getByText("57 tamu, 114 orang")).toBeInViewport();
    seen.push(...await rows.getByRole("button", { name: /^Hapus / }).evaluateAll((all) => all.map((b) => b.getAttribute("aria-label"))));
  }
  expect(new Set(seen).size).toBe(57);
  await expect(page.getByText("51–57 dari 57 tamu")).toBeVisible();

  // A filter starts again at the first page. Spelling differences do not split a group.
  await choose("Filter pihak", "Mempelai wanita");
  await expect(page.getByText("1–10 dari 26 tamu")).toBeVisible();
  await page.getByRole("combobox", { name: "Filter grup" }).click();
  await expect(page.getByRole("option")).toHaveText(["Semua grup", "Keluarga", /^teman kantor$/i, "Tanpa grup"]);
  await page.getByRole("option", { name: "Keluarga", exact: true }).click();
  await expect(page.getByText("Tidak ada tamu yang cocok")).toBeVisible();
  await choose("Filter grup", "Semua grup");

  // Removing the only guest on the last page goes back one page.
  await choose("Jumlah tamu per halaman", "25 per halaman");
  await expect(rows).toHaveCount(25);
  await pages.getByRole("button", { name: "Halaman 2", exact: true }).click();
  await expect(rows).toHaveCount(1);
  await rows.getByRole("button", { name: /^Hapus / }).click();
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(rows).toHaveCount(25);
  await expect(pages).toHaveCount(0);

  await page.getByRole("button", { name: "Hapus filter" }).click();
  await choose("Filter grup", "Tanpa grup");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("Pak RT");
  await expect(page.getByText("1 tamu, 2 orang")).toBeVisible();

  // The form offers the groups in use, takes a new one, and can leave it empty again.
  const group = page.getByRole("dialog").getByRole("button", { name: "Grup", exact: true });
  await page.getByRole("button", { name: "Ubah Pak RT" }).click();
  await group.click();
  await expect(page.getByRole("option")).toHaveText(["Tanpa grup", "Keluarga", /^teman kantor$/i]);
  await page.getByPlaceholder("Cari atau tulis grup baru").fill("KELUARGA");
  await page.getByRole("option", { name: 'Buat "KELUARGA"' }).click();
  await expect(group).toContainText("Keluarga");
  await group.click();
  await page.getByPlaceholder("Cari atau tulis grup baru").fill("Tetangga");
  await page.getByRole("option", { name: 'Buat "Tetangga"' }).click();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await choose("Filter grup", "Tetangga");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("Pak RT");
  await page.getByRole("button", { name: "Ubah Pak RT" }).click();
  await expect(group).toContainText("Tetangga");
  await group.click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath("tamu-grup.png") });
  await page.getByRole("option", { name: "Tanpa grup" }).click();
  await expect(group).toContainText("Pilih atau buat grup");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await choose("Filter grup", "Tanpa grup");
  await expect(rows).toHaveCount(1);
  await expect(rows).not.toContainText("Tetangga");
});
