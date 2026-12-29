import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createWedding, linkIn, password, randomIp, signUp, lowContrast } from "./helpers";

test("sign up, create a wedding, then manage tasks, budget and guests", async ({ browser }, info) => {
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
  const email = `${randomUUID()}@example.com`;
  await page.getByLabel("Email").fill(email);
  const passwordField = page.getByLabel("Password", { exact: true });
  await passwordField.fill(password);
  await expect(passwordField).toHaveAttribute("type", "password");
  const iconRequests: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/_nuxt_icon/")) iconRequests.push(request.url()); });
  await page.getByRole("button", { name: "Tampilkan password" }).click();
  await expect(passwordField).toHaveAttribute("type", "text");
  await expect(passwordField).toHaveValue(password);
  await page.getByRole("button", { name: "Sembunyikan password" }).click();
  expect(iconRequests, "icons should be bundled").toEqual([]);
  await expect(passwordField).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(page.getByRole("heading", { name: "Cek email kamu" })).toBeVisible();
  await page.goto(await linkIn(email, "verifikasi"));

  await expect(page.getByRole("heading", { name: "Pernikahan" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Buat pernikahan" }).click();
  await page.getByLabel("Nama pernikahan").fill("Rani & Bayu");
  await page.getByRole("button", { name: "Tanggal" }).click();
  // The heading zooms out from days to months to years.
  const calendar = page.locator("[data-slot=content]").filter({ has: page.getByRole("button", { name: "Hari ini" }) });
  const heading = calendar.locator("[data-slot=heading] button");
  await heading.click();
  await heading.click();
  await calendar.getByText("2030", { exact: true }).click();
  await calendar.getByText("Jun", { exact: true }).click();
  await page.screenshot({ path: info.outputPath("kalender.png") });
  await calendar.locator("[data-value='2030-06-15']").click();
  await expect(page.getByRole("button", { name: "Tanggal" })).toHaveText("Sabtu, 15 Juni 2030");
  await page.getByLabel("Total anggaran").fill("100000000");
  await expect(page.getByLabel("Total anggaran")).toHaveValue("100.000.000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/hari lagi/).first()).toBeVisible();
  await expect(page.getByText("0 dari 23")).toBeVisible();

  await page.getByRole("link", { name: "Tugas", exact: true }).click();
  await page.getByRole("checkbox", { name: "Selesai: Survei dan booking venue" }).click();
  await expect(page.getByRole("heading", { name: "Selesai (1)" })).toBeVisible();

  // A due date can be set and cleared again.
  await page.getByRole("button", { name: "Tambah tugas" }).click();
  await page.getByRole("button", { name: "Tenggat" }).click();
  await page.getByRole("button", { name: "Hari ini" }).click();
  await expect(page.getByRole("button", { name: "Tenggat" })).toHaveText(new RegExp(String(new Date().getFullYear())));
  await page.getByRole("button", { name: "Tenggat" }).click();
  await page.getByRole("button", { name: "Kosongkan" }).click();
  await expect(page.getByRole("button", { name: "Tenggat" })).toHaveText("Pilih tanggal");
  await page.getByRole("button", { name: "Batal" }).click();

  await page.getByRole("link", { name: "Budget", exact: true }).click();
  await page.getByRole("button", { name: "Tambah pos" }).click();
  await page.getByLabel("Nama pos").fill("Katering 500 porsi");
  await page.getByRole("button", { name: "Kategori" }).click();
  await page.getByRole("option", { name: "Katering" }).click();
  await page.getByLabel("Rencana").fill("120000000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/melebihi anggaran/)).toContainText("20.000.000");

  // A category of their own, which vendors can then use too. Other spelling of a known one does not make a second.
  await page.getByRole("button", { name: "Tambah pos" }).click();
  await page.getByLabel("Nama pos").fill("Tiket pesawat");
  await page.getByRole("button", { name: "Kategori" }).click();
  await page.getByPlaceholder("Cari atau tulis kategori baru").fill("Bulan madu");
  await page.getByRole("option", { name: 'Buat "Bulan madu"' }).click();
  await page.getByLabel("Rencana").fill("8000000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("row", { name: /Tiket pesawat/ })).toContainText("Bulan madu");
  await page.getByRole("link", { name: "Vendor", exact: true }).click();
  await page.getByRole("button", { name: "Tambah vendor" }).click();
  await page.getByRole("button", { name: "Kategori" }).click();
  await expect(page.getByRole("option", { name: "Bulan madu" })).toBeVisible();
  await page.getByPlaceholder("Cari atau tulis kategori baru").fill("bulan MADU");
  await page.screenshot({ path: info.outputPath("kategori-buat.png") });
  await page.getByRole("option", { name: 'Buat "bulan MADU"' }).click();
  await expect(page.getByRole("button", { name: "Kategori" })).toHaveText("Bulan madu");
  await page.screenshot({ path: info.outputPath("kategori.png") });
  await page.getByRole("button", { name: "Batal" }).click();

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

test("pages fit phone and desktop screens in light and dark", async ({ browser, playwright }, info) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request, true);
  const base = `/api/weddings/${wedding}`;
  const add = async (resource: string, data: object) => {
    const response = await request.post(`${base}/${resource}`, { data });
    expect(response.status(), await response.text()).toBe(201);
    return response.json();
  };
  const { id: taskId } = (await (await request.get(`${base}/tasks`)).json())[0];
  await request.patch(`${base}/tasks/${taskId}`, { data: { done: true } });
  await add("tasks", { title: "Transfer DP gedung", category: "Venue", dueDate: "2026-01-10" });
  await add("guests", { name: "Keluarga Besar Pak Hendra Wijayakusuma", groupName: "Keluarga", side: "bride", pax: 6, rsvp: "yes", phone: "081234567890" });
  await add("guests", { name: "Sari", side: "both", pax: 2, rsvp: "no" });
  await add("guests", { name: "Budi", groupName: "Teman kantor", side: "groom", pax: 3, rsvp: "pending" });
  await add("vendors", { name: "Dapur Nusantara", category: "Katering", status: "booked", price: 45_000_000, phone: "081234567890", contactName: "Bu Tini", contractUrl: "https://example.com/kontrak" });
  await add("vendors", { name: "Gedung Serbaguna Melati", category: "Venue", status: "considering", notes: "Kapasitas 600, parkir luas." });
  const food = await add("budget", { name: "Katering 500 porsi", category: "Katering", planned: 45_000_000, actual: 47_500_000 });
  await add("budget", { name: "Sewa gedung", category: "Venue", planned: 25_000_000 });
  await add("payments", { budgetItemId: food.id, label: "DP 30%", amount: 14_000_000, dueDate: "2026-01-05", paidOn: "2026-01-04" });
  await add("payments", { budgetItemId: food.id, label: "Pelunasan", amount: 33_500_000, dueDate: "2030-06-01" });

  for (const list of ["rundown", "gifts"]) expect((await request.post(`${base}/template`, { data: { list } })).status()).toBe(201);
  await add("gifts", { name: "Perhiasan", recipient: "bride", status: "bought", price: 7_500_000 });
  await add("budget", { name: "Kotak hantaran", category: "Seserahan", planned: 1_000_000 });
  const planner = await signUp(playwright, "Wedding organizer");
  await createWedding(planner.request, true);
  await createWedding(planner.request);
  const couples = await planner.request.storageState();
  const storageState = await request.storageState();
  const screens = {
    phone: { viewport: { width: 375, height: 740 }, colorScheme: "dark" },
    desktop: { viewport: { width: 1280, height: 860 }, colorScheme: "light" },
    desktopDark: { viewport: { width: 1280, height: 860 }, colorScheme: "dark" },
    phoneLight: { viewport: { width: 375, height: 740 }, colorScheme: "light" },
    wide: { viewport: { width: 1710, height: 865 }, colorScheme: "dark" },
  } as const;
  const paths = { ringkasan: "", tugas: "/tugas", budget: "/budget", vendor: "/vendor", tamu: "/tamu", rundown: "/rundown", seserahan: "/seserahan", pengaturan: "/pengaturan" };
  await Promise.all(Object.entries(screens).map(async ([size, options]) => {
    const page = await (await browser.newContext({ storageState, ...options })).newPage();
    const visit = async (name: string, url: string) => {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate((inPanel) => {
        const tables = [...document.querySelectorAll("table")].map((t) => t.scrollWidth - t.parentElement!.clientWidth);
        // Blocks on the page must keep their full height instead of being squeezed to fit the screen.
        const body = document.querySelector("[data-slot=body]:has(.sheet)");
        if (inPanel && !body) throw new Error("page body not found");
        const blocks = [...(body?.children ?? [])];
        const clipped = blocks.map((b) => b.scrollHeight - b.clientHeight - 2);
        return Math.max(...clipped, document.documentElement.scrollWidth - window.innerWidth, ...tables);
      }, url.startsWith("/w/"));
      expect(overflow, `${size} ${name}`).toBeLessThanOrEqual(0);
      // Titles cut off long text, which must not also cut off the tail of a "g".
      const cutTitles = await page.evaluate(() => [...document.querySelectorAll("h1, h2, h3")].filter((title) => {
        if (getComputedStyle(title).overflowY === "visible" || !title.getClientRects().length) return false;
        const range = document.createRange();
        range.selectNodeContents(title);
        const text = range.getBoundingClientRect();
        const box = title.getBoundingClientRect();
        return text.top < box.top - 1 || text.bottom > box.bottom + 1;
      }).map((title) => title.textContent));
      expect.soft(cutTitles, `${size} ${name}`).toEqual([]);
      const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src));
      expect(broken, `${size} ${name}`).toEqual([]);
      expect.soft(await lowContrast(page), `contrast on ${size} ${name}`).toEqual([]);
      await page.screenshot({ path: info.outputPath(`${size}-${name}.png`) });
      // The lower half, which scrolls inside the panel.
      await page.evaluate(() => { document.querySelector("[data-slot=body]:has(.sheet)")?.scrollTo(0, 1e6); });
      if (["ringkasan", "budget", "tamu"].includes(name)) await page.screenshot({ path: info.outputPath(`${size}-${name}-bawah.png`) });
    };
    for (const [name, path] of Object.entries(paths)) await visit(name, `/w/${wedding}${path}`);
    await visit("daftar-pernikahan", "/");
    await page.context().clearCookies();
    await page.context().addCookies(couples.cookies);
    await visit("dua-pernikahan", "/");
    await page.context().clearCookies();
    await visit("masuk", "/masuk");
    const dark = () => page.evaluate(() => document.documentElement.classList.contains("dark"));
    const before = await dark();
    await page.getByRole("button", { name: /mode/i }).click();
    expect(await dark()).toBe(!before);
  }));
});
