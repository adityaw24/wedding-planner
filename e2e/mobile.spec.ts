import { expect, test, type Page } from "@playwright/test";
import { createWedding, signUp } from "./helpers";

const SIZES = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 768, height: 1024 }];

/** What a thumb or a small screen would trip over. Empty when the page is fine. */
const problemsOn = (page: Page) => page.evaluate((screenWidth) => {
  // innerWidth grows along with content that is too wide, so the real screen width is passed in.
  const found: string[] = [];
  const name = (el: Element) => `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}"`;
  if (document.documentElement.scrollWidth > screenWidth) found.push(`page scrolls sideways by ${document.documentElement.scrollWidth - screenWidth}px`);
  // While a dialog is open, the page behind it does not matter.
  const root = [...document.querySelectorAll("[role=dialog]")].at(-1) ?? document;
  for (const el of root.querySelectorAll("a, button, input, textarea, h1, h2, p, dd, td")) {
    const box = el.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1 || el.closest(".sr-only") || getComputedStyle(el).visibility === "hidden") continue;
    if (box.left < -1 || box.right > screenWidth + 1) found.push(`${name(el)} runs off the screen`);
    if (el.matches("h1, h2, p, dd, button") && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline") found.push(`${name(el)} is cut off`);
    if (el.matches("button, a") && !el.closest("p, [data-slot=grid]") && Math.min(box.width, box.height) < 32 && !el.matches("[role=switch], [role=checkbox]")) found.push(`${name(el)} is only ${Math.round(box.width)}x${Math.round(box.height)}`);
    // iPhones zoom in on fields with smaller text.
    if (screenWidth < 768 && el.matches("input:not([type=file]):not([aria-hidden=true]), textarea") && parseFloat(getComputedStyle(el).fontSize) < 16) found.push(`${name(el)} ${el.id} has small text`);
  }
  // The camera cutout of recent iPhones covers the middle of the top edge.
  if (screenWidth >= 375 && screenWidth <= 440) {
    const covered = (box: DOMRect) => box.width > 1 && box.bottom > 11 && box.top < 50 && box.right > screenWidth / 2 - 63 && box.left < screenWidth / 2 + 63;
    // Rows scrolled up behind the page header are not on screen.
    const scrolledAway = (el: Element) => {
      const panel = el.closest("[data-slot=body]");
      return !!panel && el.getBoundingClientRect().top < panel.getBoundingClientRect().top;
    };
    const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const el = texts.currentNode.parentElement!;
      if (!texts.currentNode.textContent!.trim() || el.closest("script, style, .sr-only") || !el.checkVisibility() || scrolledAway(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(texts.currentNode);
      if ([...range.getClientRects()].some(covered)) found.push(`${name(el)} is under the camera cutout`);
    }
    for (const el of root.querySelectorAll("a, button")) if (el.checkVisibility() && !scrolledAway(el) && covered(el.getBoundingClientRect())) found.push(`${name(el)} is under the camera cutout`);
  }
  return [...new Set(found)];
}, page.viewportSize()!.width);

for (const viewport of SIZES) {
  test(`everything fits and can be tapped at ${viewport.width}px`, async ({ browser, playwright }, info) => {
    const { request } = await signUp(playwright, "Wisnu Aditya Pratama");
    const wedding = await createWedding(request, true);
    const base = `/api/weddings/${wedding}`;
    const add = async (resource: string, data: object) => {
      const response = await request.post(`${base}/${resource}`, { data });
      expect(response.status(), await response.text()).toBe(201);
      return response.json();
    };
    await request.patch(base, { data: { title: "Kusumaningtyas & Wijayakusuma", venue: "Ballroom Hotel Swiss-Belinn Balikpapan", weddingDate: "2030-06-15", totalBudget: 1_250_000_000, shiftTasks: false } });
    await add("tasks", { title: "Transfer DP gedung dan minta kuitansi ke bagian keuangan hotel", category: "Undangan & suvenir", dueDate: "2026-01-10" });
    await add("guests", { name: "Keluarga Besar Pak Hendra Wijayakusuma", groupName: "Keluarga besar Balikpapan", side: "bride", pax: 6, rsvp: "yes", phone: "081234567890" });
    await add("vendors", { name: "Dapur Nusantara Catering", category: "Undangan & suvenir", status: "considering", price: 145_000_000, phone: "081234567890", contactName: "Ibu Kartini Wulandari", contractUrl: "https://example.com/kontrak" });
    const item = await add("budget", { name: "Katering 500 porsi", category: "Katering", planned: 1_245_000_000, actual: 1_347_500_000 });
    await add("payments", { budgetItemId: item.id, label: "Pelunasan tahap kedua", amount: 833_500_000, dueDate: "2030-06-01" });

    for (const list of ["rundown", "gifts"]) expect((await request.post(`${base}/template`, { data: { list } })).status()).toBe(201);
    await add("rundown", { title: "Penyambutan rombongan keluarga besar mempelai", startTime: "07:45", endTime: "08:00", personInCharge: "Pak Hendra Wijayakusuma", location: "Lobi utama Swiss-Belinn", notes: "Siapkan payung dan pagar ayu di pintu masuk." });
    await add("gifts", { name: "Perlengkapan ibadah dan perawatan", recipient: "bride", status: "bought", price: 1_250_000, url: "https://example.com/barang" });
    await request.post(`${base}/rundown-link`);
    const { rundownToken } = await (await request.get(base)).json();
    const context = await browser.newContext({ storageState: await request.storageState(), viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const found: Record<string, string[]> = {};
    const check = async (name: string) => {
      const list = await problemsOn(page);
      if (list.length) found[name] = list;
      await page.screenshot({ path: info.outputPath(`m${viewport.width}-${name}.png`) });
    };
    const visit = async (name: string, url: string) => {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      await check(name);
    };
    const dialog = async (name: string, button: string, date?: string) => {
      await page.getByRole("button", { name: button, exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.waitForTimeout(300);
      await check(`${name}-dialog`);
      if (date) {
        await page.getByRole("button", { name: date }).click();
        await expect(page.getByRole("button", { name: "Hari ini" })).toBeInViewport({ ratio: 1 });
        await page.waitForTimeout(300);
        await check(`${name}-kalender`);
      }
    };
    await visit("depan", "/");
    await dialog("depan", "Buat pernikahan", "Tanggal");
    await visit("ringkasan", `/w/${wedding}`);
    await visit("tugas", `/w/${wedding}/tugas`);
    await dialog("tugas", "Tambah tugas", "Tenggat");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Kategori" }).click();
    await page.getByPlaceholder("Cari atau tulis kategori baru").fill("Foto");
    await expect(page.getByRole("option", { name: 'Buat "Foto"' })).toBeInViewport({ ratio: 1 });
    await page.waitForTimeout(300);
    await check("tugas-kategori");
    await visit("budget", `/w/${wedding}/budget`);
    await dialog("budget", "Tambah pembayaran", "Tanggal bayar");
    await page.goto(`/w/${wedding}/vendor`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^Pilih file untuk/).setInputFiles({ name: "Kontrak katering pernikahan keluarga besar versi terakhir.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(1_500_000) });
    await expect(page.getByRole("list", { name: /^File / })).toBeVisible();
    await check("vendor");
    await dialog("vendor", "Tambah vendor");
    const many = Array.from({ length: 260 }, (_, i) => ({ name: `Tamu ${i + 1}`, groupName: `Rombongan ${i % 30}`, side: "groom", pax: 2, phone: null, rsvp: "pending", notes: null }));
    expect((await request.post(`${base}/guests-import`, { data: { guests: many } })).status()).toBe(200);
    await visit("tamu", `/w/${wedding}/tamu`);
    await page.getByRole("button", { name: "Halaman 3", exact: true }).click();
    await page.getByRole("button", { name: "Halaman terakhir" }).scrollIntoViewIfNeeded();
    await check("tamu-halaman");
    await dialog("tamu", "Tambah tamu");
    await page.getByRole("dialog").getByRole("button", { name: "Grup", exact: true }).click();
    await page.getByPlaceholder("Cari atau tulis grup baru").fill("Tetangga");
    await page.getByRole("option", { name: 'Buat "Tetangga"' }).click();
    await page.waitForTimeout(300);
    await check("tamu-grup");
    await visit("rundown", `/w/${wedding}/rundown`);
    await dialog("rundown", "Tambah");
    await visit("seserahan", `/w/${wedding}/seserahan`);
    await dialog("seserahan", "Tambah");
    await visit("rundown-publik", `/rundown/${rundownToken}`);
    await visit("pengaturan", `/w/${wedding}/pengaturan`);
    await page.getByRole("button", { name: /sidebar|bilah|menu/i }).first().click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Pengaturan" })).toBeInViewport();
    await page.waitForTimeout(300);
    await check("menu");
    await context.clearCookies();
    await visit("masuk", "/masuk");
    await visit("buat-akun", "/daftar");
    expect(found).toEqual({});
  });
}

test("the sign-in form is fully visible on every kind of screen", async ({ browser }, info) => {
  for (const [width, height] of [[320, 568], [430, 932], [844, 390], [768, 1024], [1024, 768], [1024, 1366], [1710, 865]] as const) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    for (const path of ["masuk", "daftar", "lupa-password"]) {
      await page.goto(`/${path}`);
      await page.waitForLoadState("networkidle");
      expect(await problemsOn(page), `${path} ${width}x${height}`).toEqual([]);
      await page.screenshot({ path: info.outputPath(`auth-${path}-${width}x${height}.png`) });
      if (path === "masuk" && height > 600) await expect(page.getByRole("link", { name: "Lupa password" })).toBeInViewport({ ratio: 1 });
    }
    await page.context().close();
  }
});
