import { expect, test } from "@playwright/test";
import { createWedding, signUp } from "./helpers";

const pdf = { name: "Kontrak (final) & lampiran.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 kontrak") };

test("files can be attached to a vendor, opened, and removed", async ({ browser, playwright }, info) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const base = `/api/weddings/${wedding}`;
  expect((await request.post(`${base}/vendors`, { data: { name: "Dapur Nusantara", category: "Katering", status: "booked" } })).status()).toBe(201);
  const page = await (await browser.newContext({ storageState: await request.storageState() })).newPage();
  await page.goto(`/w/${wedding}/vendor`);
  await page.waitForLoadState("networkidle");

  const input = page.getByLabel("Pilih file untuk Dapur Nusantara");
  const files = page.getByRole("list", { name: "File Dapur Nusantara" }).getByRole("listitem");
  await input.setInputFiles([pdf, { name: "menu.HEIC", mimeType: "", buffer: Buffer.alloc(300_000) }, { name: "virus.exe", mimeType: "", buffer: Buffer.from("x") }]);
  await expect(files).toHaveCount(2);
  await expect(page.getByText("Jenis file tidak didukung", { exact: false }).first()).toBeVisible();
  await expect(files.nth(1)).toContainText("0,3 MB");
  await page.screenshot({ path: info.outputPath("vendor-file.png") });
  await input.setInputFiles({ name: "besar.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await expect(page.getByText("Maksimal 10 MB", { exact: false }).first()).toBeVisible();

  const [file, photo] = await (await request.get(`${base}/vendor-files`)).json();
  const opened = await request.get(`${base}/vendor-files/${file.id}`);
  expect(await opened.text()).toBe("%PDF-1.4 kontrak");
  expect(opened.headers()["content-type"]).toBe("application/pdf");
  expect(opened.headers()["content-disposition"]).toBe("inline; filename*=UTF-8''Kontrak%20%28final%29%20%26%20lampiran.pdf");
  const redirect = await request.get(`${base}/vendor-files/${photo.id}`, { maxRedirects: 0 });
  expect(redirect.status()).toBe(302);
  const stored = redirect.headers().location!;
  expect(stored).toContain("X-Amz-Expires=300");

  await page.getByRole("button", { name: `Hapus file ${pdf.name}` }).click();
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(files).toHaveCount(1);
  expect((await request.get(opened.url())).status()).toBe(404);

  // Removing the vendor removes its files from storage too.
  expect((await request.get(stored)).status()).toBe(200);
  await page.getByRole("button", { name: "Hapus Dapur Nusantara" }).click();
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByText("Belum ada vendor di sini")).toBeVisible();
  expect((await request.get(stored)).status()).toBe(404);
});

test("vendor files stay within one wedding and within limits", async ({ playwright }) => {
  const { request } = await signUp(playwright, "Rani");
  const wedding = await createWedding(request);
  const base = `/api/weddings/${wedding}`;
  const vendor = await (await request.post(`${base}/vendors`, { data: { name: "Gedung", category: "Venue", status: "booked" } })).json();
  const start = (size = pdf.buffer.length, name = pdf.name, vendorId = vendor.id) => request.post(`${base}/vendor-files`, { data: { vendorId, name, size } });

  const { id, uploadUrl } = await (await start()).json();
  // Nothing has arrived yet, so the file is neither listed nor opened.
  expect(await (await request.get(`${base}/vendor-files`)).json()).toEqual([]);
  expect((await request.get(`${base}/vendor-files/${id}`)).status()).toBe(404);
  await fetch(uploadUrl, { method: "PUT", body: pdf.buffer });
  expect((await request.post(`${base}/vendor-files/${id}/complete`)).status()).toBe(200);

  // A file of another size than announced is thrown away.
  const other = await (await start(5)).json();
  await fetch(other.uploadUrl, { method: "PUT", body: "much longer than five" });
  expect((await request.post(`${base}/vendor-files/${other.id}/complete`)).status()).toBe(400);
  expect(await (await request.get(`${base}/vendor-files`)).json()).toHaveLength(1);

  expect((await start(10, "halaman.html")).status()).toBe(400);
  expect((await start(10 * 1024 * 1024 + 1)).status()).toBe(400);
  const answers = await Promise.all(Array.from({ length: 11 }, () => start(10 * 1024 * 1024)));
  expect(answers.filter((a) => a.status() === 201)).toHaveLength(9);

  const stranger = await signUp(playwright, "Orang lain");
  const theirs = await createWedding(stranger.request);
  expect((await stranger.request.get(`${base}/vendor-files`)).status()).toBe(404);
  for (const at of [base, `/api/weddings/${theirs}`]) {
    expect((await stranger.request.get(`${at}/vendor-files/${id}`)).status()).toBe(404);
    expect((await stranger.request.delete(`${at}/vendor-files/${id}`)).status()).toBe(404);
    expect((await stranger.request.post(`${at}/vendor-files`, { data: { vendorId: vendor.id, name: "a.pdf", size: 5 } })).status()).toBe(404);
  }

  // Viewers can open files but not change them.
  const { path, token } = await (await request.post(`${base}/invites`, { data: { role: "viewer" } })).json();
  const invite = token ?? String(path).split("/").at(-1);
  expect((await stranger.request.post(`/api/invites/${invite}/accept`)).ok()).toBe(true);
  expect((await stranger.request.get(`${base}/vendor-files/${id}`)).status()).toBe(200);
  expect((await stranger.request.delete(`${base}/vendor-files/${id}`)).status()).toBe(403);

  const link = (await request.get(`${base}/vendor-files/${id}`, { maxRedirects: 0 })).headers().location!;
  expect((await request.delete(base)).status()).toBe(200);
  expect((await request.get(link)).status()).toBe(404);
});
