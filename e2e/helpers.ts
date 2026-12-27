import { randomInt, randomUUID } from "node:crypto";
import { expect, type APIRequestContext, type Playwright } from "@playwright/test";

export const baseURL = "http://localhost:3100";
export const password = "rahasia-panjang-1";

/** Sign-up is rate limited per IP, so each test user gets its own. */
export const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export async function signUp(playwright: Playwright, name: string) {
  const request = await playwright.request.newContext({
    baseURL, extraHTTPHeaders: { "x-forwarded-for": randomIp(), origin: baseURL },
  });
  const email = `${randomUUID()}@example.com`;
  const response = await request.post("/api/auth/sign-up/email", { data: { name, email, password } });
  expect(response.ok(), await response.text()).toBe(true);
  return { request, email };
}

export async function createWedding(request: APIRequestContext, useTemplate = false) {
  const response = await request.post("/api/weddings", {
    data: { title: "Rani & Bayu", weddingDate: "2030-06-15", totalBudget: 100_000_000, useTemplate },
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()).id as string;
}
