import { expect, test } from "@playwright/test";
import { createWedding, signUp } from "./helpers";

const guest = { name: "Sari", side: "both", pax: 2, rsvp: "pending" };
const vendor = { name: "Katering A", category: "Katering", status: "booked" };

test("requests without a session are refused", async ({ request }) => {
  expect((await request.get("/api/weddings")).status()).toBe(401);
  expect((await request.get("/api/weddings/00000000-0000-4000-8000-000000000000/guests")).status()).toBe(401);
});

test("one couple cannot read or change another couple's wedding", async ({ playwright }) => {
  const [a, b] = await Promise.all([signUp(playwright, "Rani"), signUp(playwright, "Orang lain")]);
  const [weddingA, weddingB] = await Promise.all([createWedding(a.request), createWedding(b.request)]);
  const guestA = await (await a.request.post(`/api/weddings/${weddingA}/guests`, { data: guest })).json();
  const vendorA = await (await a.request.post(`/api/weddings/${weddingA}/vendors`, { data: vendor })).json();

  const denied = [
    b.request.get(`/api/weddings/${weddingA}`),
    b.request.get(`/api/weddings/${weddingA}/guests`),
    b.request.post(`/api/weddings/${weddingA}/guests`, { data: guest }),
    b.request.post(`/api/weddings/${weddingA}/guests-import`, { data: { guests: [guest] } }),
    b.request.post(`/api/weddings/${weddingA}/invites`, { data: { role: "editor" } }),
    b.request.patch(`/api/weddings/${weddingA}`, { data: { title: "x" } }),
    b.request.delete(`/api/weddings/${weddingA}`),
    b.request.get(`/api/weddings/${weddingA}/rundown`),
    b.request.get(`/api/weddings/${weddingA}/gifts`),
    b.request.post(`/api/weddings/${weddingA}/template`, { data: { list: "gifts" } }),
    b.request.post(`/api/weddings/${weddingA}/rundown-link`),
    b.request.delete(`/api/weddings/${weddingA}/rundown-link`),
    // Someone else's row reached through your own wedding.
    b.request.patch(`/api/weddings/${weddingB}/guests/${guestA.id}`, { data: { name: "x" } }),
    b.request.delete(`/api/weddings/${weddingB}/guests/${guestA.id}`),
  ];
  for (const response of await Promise.all(denied)) expect(response.status(), response.url()).toBe(404);

  const crossLink = await b.request.post(`/api/weddings/${weddingB}/budget`, {
    data: { name: "Makan", category: "Katering", planned: 1, vendorId: vendorA.id },
  });
  expect(crossLink.status()).toBe(400);
  expect(await (await a.request.get(`/api/weddings/${weddingA}/guests`)).json()).toMatchObject([{ name: "Sari" }]);
});

test("weddingId in the body cannot move a row to another wedding", async ({ playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const [first, second] = await Promise.all([createWedding(request), createWedding(request)]);
  const created = await (await request.post(`/api/weddings/${first}/guests`, { data: { ...guest, weddingId: second } })).json();
  expect(created.weddingId).toBe(first);
});

test("an invite works once, and viewers cannot edit", async ({ playwright }) => {
  const [owner, viewer, late] = await Promise.all(["Pemilik", "Ibu", "Terlambat"].map((n) => signUp(playwright, n)));
  const wedding = await createWedding(owner!.request);
  const { path } = await (await owner!.request.post(`/api/weddings/${wedding}/invites`, { data: { role: "viewer" } })).json();
  const accept = `/api/invites/${path.split("/").pop()}/accept`;

  const results = await Promise.all([viewer!.request.post(accept), late!.request.post(accept)]);
  expect(results.map((r) => r.status()).sort()).toEqual([200, 404]);
  const joined = results[0]!.ok() ? viewer! : late!;

  expect((await joined.request.get(`/api/weddings/${wedding}/guests`)).status()).toBe(200);
  expect((await joined.request.post(`/api/weddings/${wedding}/guests`, { data: guest })).status()).toBe(403);
  expect((await joined.request.post(`/api/weddings/${wedding}/invites`, { data: { role: "editor" } })).status()).toBe(403);
  expect((await joined.request.delete(`/api/weddings/${wedding}`)).status()).toBe(403);

  const { members } = await (await owner!.request.get(`/api/weddings/${wedding}`)).json();
  const ownerId = members.find((m: { role: string }) => m.role === "owner").userId;
  const joinedId = members.find((m: { role: string }) => m.role === "viewer").userId;
  expect((await joined.request.delete(`/api/weddings/${wedding}/members/${ownerId}`)).status()).toBe(403);
  expect((await owner!.request.delete(`/api/weddings/${wedding}/members/${ownerId}`)).status()).toBe(403);
  expect((await owner!.request.delete(`/api/weddings/${wedding}/members/${joinedId}`)).status()).toBe(200);
  expect((await joined.request.get(`/api/weddings/${wedding}/guests`)).status()).toBe(404);
});

test("moving the date shifts only unfinished tasks", async ({ playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const task = { category: "Venue", dueDate: "2030-06-01" };
  await request.post(`/api/weddings/${wedding}/tasks`, { data: { ...task, title: "buka" } });
  await request.post(`/api/weddings/${wedding}/tasks`, { data: { ...task, title: "beres", done: true } });
  const saved = await request.patch(`/api/weddings/${wedding}`, { data: { weddingDate: "2030-06-25", shiftTasks: true } });
  expect(saved.status()).toBe(200);
  const tasks: { title: string; dueDate: string }[] = await (await request.get(`/api/weddings/${wedding}/tasks`)).json();
  expect(Object.fromEntries(tasks.map((t) => [t.title, t.dueDate]))).toEqual({ buka: "2030-06-11", beres: "2030-06-01" });
});

test("invalid input is rejected", async ({ playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const base = `/api/weddings/${await createWedding(request)}`;
  expect((await request.post(`${base}/guests`, { data: { ...guest, pax: 0 } })).status()).toBe(400);
  expect((await request.post(`${base}/vendors`, { data: { ...vendor, contractUrl: "javascript:alert(1)" } })).status()).toBe(400);
  expect((await request.get(`${base}/constructor`)).status()).toBe(404);
  expect((await request.get(`${base}/members`)).status()).not.toBe(200);
});

test("the wedding list shows figures of each wedding separately", async ({ playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const [full, empty] = [await createWedding(request), await createWedding(request)];
  const add = async (resource: string, data: object) => {
    const response = await request.post(`/api/weddings/${full}/${resource}`, { data });
    expect(response.status(), await response.text()).toBe(201);
    return response.json();
  };
  await add("tasks", { title: "A", category: "Venue", done: true });
  await add("tasks", { title: "B", category: "Venue" });
  await add("vendors", { name: "A", category: "Venue", status: "booked" });
  await add("vendors", { name: "B", category: "Venue", status: "considering" });
  const item = await add("budget", { name: "Gedung", category: "Venue", planned: 9_000_000 });
  await add("payments", { budgetItemId: item.id, label: "DP", amount: 2_000_000, paidOn: "2026-01-04" });
  await add("payments", { budgetItemId: item.id, label: "Sisa", amount: 7_000_000 });
  await add("guests", { name: "A", side: "both", pax: 3, rsvp: "yes" });
  await add("guests", { name: "B", side: "both", pax: 2, rsvp: "no" });

  const list: { id: string }[] = await (await request.get("/api/weddings")).json();
  expect(list).toHaveLength(2);
  expect(list.find((w) => w.id === full)).toMatchObject({ tasks: 2, tasksDone: 1, vendors: 2, vendorsBooked: 1, paid: 2_000_000, invited: 5, coming: 3 });
  expect(list.find((w) => w.id === empty)).toMatchObject({ tasks: 0, tasksDone: 0, vendors: 0, vendorsBooked: 0, paid: 0, invited: 0, coming: 0 });
});
