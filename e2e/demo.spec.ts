import { expect, test } from "@playwright/test";
import { baseURL, lowContrast, randomIp, signUp } from "./helpers";

test("the demo opens without an account and cannot be changed", async ({ page, playwright }, info) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
  await page.goto("/masuk");
  await page.getByRole("link", { name: "Lihat demo tanpa akun" }).click();
  await expect(page.getByRole("heading", { name: "Laras & Dimas" })).toBeVisible();
  await expect(page.getByText("Mode demo.")).toBeVisible();
  const base = new URL(page.url()).pathname;
  for (const path of ["", "/tugas", "/budget", "/vendor", "/tamu", "/rundown", "/seserahan", "/pengaturan"]) {
    await page.goto(base + path);
    await page.waitForLoadState("networkidle");
    expect(await lowContrast(page), path).toEqual([]);
    await expect(page.getByRole("button", { name: /^(Tambah|Hapus|Edit|Keluarkan)/ })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath(`demo${path.replace("/", "-")}.png`) });
  }

  const visitor = await playwright.request.newContext({ baseURL, storageState: await page.context().storageState(), extraHTTPHeaders: { origin: baseURL, "x-forwarded-for": randomIp() } });
  const api = `/api${base.replace("/w/", "/weddings/")}`;
  const { members } = await (await visitor.get(api)).json();
  const me = members.find((m: { name: string }) => m.name === "Pengunjung demo").userId;
  const refused = [
    visitor.post("/api/weddings", { data: { title: "X", weddingDate: "2030-01-01", totalBudget: 0, useTemplate: false } }),
    visitor.post(`${api}/tasks`, { data: { title: "X", category: "Venue" } }),
    visitor.patch(`${api}/reminders`, { data: { enabled: true } }),
    visitor.delete(`${api}/members/${me}`),
    visitor.delete(api),
    // These would show or end the sessions of other visitors, or rename the account.
    visitor.get("/api/auth/list-sessions"),
    visitor.post("/api/auth/revoke-sessions", { data: {} }),
    visitor.post("/api/auth/update-user", { data: { name: "X" } }),
    visitor.post("/api/auth/change-password", { data: { currentPassword: "x", newPassword: "rahasia-baru-1" } }),
  ];
  for (const response of await Promise.all(refused)) expect(response.status(), response.url()).toBe(403);
  expect((await visitor.get(api)).status()).toBe(200);

  await page.getByRole("button", { name: "Buat akun sendiri" }).click();
  await expect(page.getByRole("heading", { name: "Buat akun" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("the demo never replaces someone's own session, and others cannot see it", async ({ browser, playwright }) => {
  const { request, email } = await signUp(playwright, "Rani");
  const page = await (await browser.newContext({ storageState: await request.storageState() })).newPage();
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Pernikahan", exact: true })).toBeVisible();
  expect((await (await page.request.get("/api/me")).json()).user.email).toBe(email);
  expect((await request.get("/api/weddings/d3300000-0000-4000-8000-000000000001")).status()).toBe(404);
});

test("visitors who arrive together share one demo", async ({ playwright }) => {
  const open = async () => (await playwright.request.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": randomIp() } })).post("/api/demo");
  const responses = await Promise.all(Array.from({ length: 6 }, open));
  expect(responses.map((r) => r.status())).toEqual(Array(6).fill(200));
});
