import { DEMO_EMAIL } from "../../shared/demo";


/** Signs the visitor in to the shared read-only account. Goes through Better Auth, so its rate limit applies. */
export default defineEventHandler(async (event) => {
  await prepareDemo();
  const origin = process.env.BETTER_AUTH_URL ?? "";
  const headers = new Headers({ "content-type": "application/json", origin });
  for (const name of ["x-forwarded-for", "user-agent"]) {
    const value = getHeader(event, name);
    if (value) headers.set(name, value);
  }
  const response = await useAuth().handler(new Request(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers, body: JSON.stringify({ email: DEMO_EMAIL, password: demoPassword() }),
  }));
  if (response.status === 429) throw createError({ statusCode: 429, message: "Terlalu banyak percobaan. Coba lagi sebentar lagi." });
  if (!response.ok) throw createError({ statusCode: 500, message: "Demo belum bisa dibuka" });
  for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event, "set-cookie", cookie);
  return { weddingId: DEMO_WEDDING_ID };
});
