import { randomInt, randomUUID } from "node:crypto";
import { expect, type APIRequestContext, type Playwright, type Page } from "@playwright/test";

export const baseURL = "http://localhost:3100";
export const password = "rahasia-panjang-1";

/** Sign-up is rate limited per IP, so each test user gets its own. */
export const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

/** Bodies of the emails sent to an address whose subject starts with `subject`. */
export async function mailTo(email: string, subject: string): Promise<string[]> {
  const inbox: { to: string; subject: string; body: string }[] = await (await fetch("http://127.0.0.1:3126")).json();
  return inbox.filter((mail) => mail.to === email && mail.subject.startsWith(subject)).map((mail) => mail.body);
}

const SUBJECTS = { "verifikasi": "Verifikasi", "reset-password": "Atur ulang" };

/** Waits for the email with a link to that page and returns the newest link. */
export async function linkIn(email: string, page: keyof typeof SUBJECTS) {
  await expect.poll(async () => (await mailTo(email, SUBJECTS[page])).length).toBeGreaterThan(0);
  const body = (await mailTo(email, SUBJECTS[page])).at(-1)!;
  return new RegExp(`http:\\S+/${page}\\?\\S+`).exec(body)![0];
}

export async function signUp(playwright: Playwright, name: string) {
  const request = await playwright.request.newContext({
    baseURL, extraHTTPHeaders: { "x-forwarded-for": randomIp(), origin: baseURL },
  });
  const email = `${randomUUID()}@example.com`;
  const response = await request.post("/api/auth/sign-up/email", { data: { name, email, password } });
  expect(response.ok(), await response.text()).toBe(true);
  const token = new URL(await linkIn(email, "verifikasi")).searchParams.get("token")!;
  const verified = await request.get("/api/auth/verify-email", { params: { token } });
  expect(verified.ok(), await verified.text()).toBe(true);
  return { request, email };
}

export async function createWedding(request: APIRequestContext, useTemplate = false) {
  const response = await request.post("/api/weddings", {
    data: { title: "Rani & Bayu", weddingDate: "2030-06-15", totalBudget: 100_000_000, useTemplate },
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()).id as string;
}

/** Texts that are hard to read against the color behind them (WCAG AA). Text over pictures is skipped. */
export const lowContrast = (page: Page) => page.evaluate(() => {
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const paint = (colors: string[]) => {
    canvas.clearRect(0, 0, 1, 1);
    for (const color of colors) { canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); }
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const found = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent!.trim();
    const el = walker.currentNode.parentElement!;
    const style = getComputedStyle(el);
    if (!text || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("script, style, .sr-only, :disabled, [aria-disabled=true]")) continue;
    const layers: string[] = [];
    for (let up: Element | null = el; up; up = up.parentElement) layers.unshift(getComputedStyle(up).backgroundColor);
    const [a, b] = [luminance(paint(["white", ...layers])), luminance(paint(["white", ...layers, style.color]))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) found.add(`"${text.slice(0, 40)}" ${ratio.toFixed(2)}`);
  }
  return [...found];
});
