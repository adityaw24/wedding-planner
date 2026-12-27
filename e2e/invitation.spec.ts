import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";
import type { RemoteGuest } from "../shared/invitation";
import { createWedding, signUp } from "./helpers";

const key = "k".repeat(40);

/** Stand-in for the wedding-invitation site, with the same API. */
async function fakeInvitation(guests: RemoteGuest[]) {
  const server = createServer(async (request, response) => {
    const reply = (status: number, body: object) => {
      response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    };
    if (request.headers.authorization !== `Bearer ${key}`) return reply(401, {});
    if (request.method === "GET") return reply(200, { guests });
    let body = "";
    for await (const chunk of request) body += chunk;
    for (const guest of JSON.parse(body).guests) {
      const existing = guests.find((g) => g.id === guest.id);
      if (existing) Object.assign(existing, { ...guest, phone: guest.phone ?? existing.phone, group: guest.group ?? existing.group });
      else guests.push({ ...guest, rsvpStatus: null, rsvpCount: 0, checkedInCount: 0 });
    }
    reply(200, {});
  });
  await new Promise<void>((resolve) => { server.listen(0, "127.0.0.1", resolve); });
  return { guests, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => server.close() };
}
const remote = (id: string, name: string, more: Partial<RemoteGuest> = {}): RemoteGuest => ({
  id, name, group: null, quota: 2, phone: null, rsvpStatus: null, rsvpCount: 0, checkedInCount: 0, ...more,
});
const nothing = { addToInvitation: false, addToPlanner: false, updateInvitation: false };

test("connecting is optional, and a sync brings both guest lists together", async ({ playwright, browser }) => {
  const site = await fakeInvitation([
    remote("11111111-1111-4111-8111-111111111111", "Sari", { rsvpStatus: "attending", rsvpCount: 3, checkedInCount: 3 }),
    remote("22222222-2222-4222-8222-222222222222", "Hanya Undangan"),
  ]);
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const base = `/api/weddings/${wedding}`;
  for (const guest of [{ name: "Sari", pax: 4 }, { name: "Hanya Planner", pax: 1, rsvp: "yes" }, { name: "Rombongan", pax: 30 }]) {
    expect((await request.post(`${base}/guests`, { data: { side: "both", rsvp: "pending", ...guest } })).status()).toBe(201);
  }

  const page = await (await browser.newContext({ storageState: await request.storageState() })).newPage();
  await page.goto(`/w/${wedding}/tamu`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "Export CSV" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Sinkronkan undangan/ })).toHaveCount(0);

  await page.goto(`/w/${wedding}/pengaturan`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByLabel("Alamat undangan")).toHaveCount(0);
  await page.getByRole("switch", { name: "Sambungkan ke undangan digital" }).click();
  await page.getByLabel("Alamat undangan").fill(site.url);
  await page.getByLabel("Kunci sambungan").fill("x".repeat(40));
  await page.getByRole("button", { name: "Sambungkan", exact: true }).click();
  await expect(page.getByText(/Kunci ditolak undangan/).first()).toBeVisible();
  await page.getByLabel("Kunci sambungan").fill(key);
  await page.getByRole("button", { name: "Sambungkan", exact: true }).click();
  await expect(page.getByRole("button", { name: "Putuskan sambungan" })).toBeVisible();
  expect(await (await request.get(`${base}/invitation`)).text()).not.toContain(key);

  // Opening the page brings in the RSVP, but adds nobody on either side.
  await page.goto(`/w/${wedding}/tamu`);
  await expect(page.getByText("Hadir (3)")).toBeVisible();
  await expect(page.getByText("Datang 3")).toBeVisible();
  expect(site.guests).toHaveLength(2);
  await expect(page.getByRole("cell", { name: "Hanya Undangan", exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Sinkronkan undangan (3)" }).click();
  await expect(page.getByText(/lebih dari 20 orang: Rombongan/)).toBeVisible();
  await page.getByRole("button", { name: "Sinkronkan", exact: true }).click();
  await expect(page.getByRole("cell", { name: "Hanya Undangan", exact: true })).toBeVisible();
  expect(site.guests.map((g) => g.name).sort()).toEqual(["Hanya Planner", "Hanya Undangan", "Sari"]);
  // Changing invitation data stays off unless it is ticked.
  expect(site.guests.find((g) => g.name === "Sari")!.quota).toBe(2);

  const again = await request.post(`${base}/invitation/sync`, { data: { ...nothing, addToInvitation: true, addToPlanner: true, updateInvitation: true } });
  expect(await again.json()).toMatchObject({ linked: 3, onlyPlanner: 0, onlyInvitation: 0, different: 0 });
  expect(site.guests).toHaveLength(3);
  expect(site.guests.find((g) => g.name === "Sari")).toMatchObject({ quota: 4, rsvpStatus: "attending", rsvpCount: 3 });
  const guests: { name: string; rsvp: string }[] = await (await request.get(`${base}/guests`)).json();
  expect(guests).toHaveLength(4);
  // No answer on the invitation yet, so the RSVP noted in the planner stays.
  expect(guests.find((g) => g.name === "Hanya Planner")!.rsvp).toBe("yes");

  expect((await request.delete(`${base}/invitation`)).status()).toBe(200);
  expect((await request.post(`${base}/invitation/sync`, { data: nothing })).status()).toBe(409);
  expect(await (await request.get(`${base}/guests`)).json()).toHaveLength(4);
  site.close();
});

test("only the owner can connect, and only editors can sync", async ({ playwright }) => {
  const [owner, viewer, stranger] = await Promise.all(["Pemilik", "Ibu", "Orang lain"].map((n) => signUp(playwright, n)));
  const wedding = await createWedding(owner!.request);
  const base = `/api/weddings/${wedding}/invitation`;
  const { path } = await (await owner!.request.post(`/api/weddings/${wedding}/invites`, { data: { role: "viewer" } })).json();
  await viewer!.request.post(`/api/invites/${path.split("/").pop()}/accept`);
  const data = { url: "https://undangan.example.com", key };
  expect((await viewer!.request.put(base, { data })).status()).toBe(403);
  expect((await viewer!.request.post(`${base}/sync`, { data: nothing })).status()).toBe(403);
  expect((await viewer!.request.delete(base)).status()).toBe(403);
  expect((await stranger!.request.get(base)).status()).toBe(404);
  expect((await stranger!.request.put(base, { data })).status()).toBe(404);
});
