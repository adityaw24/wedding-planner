import { isDemoUser } from "../../../shared/demo";

// Everything else, such as listing sessions or changing the name, would let visitors of the shared demo affect each other.
const DEMO_ALLOWED = [
  "get-session", "sign-out", "sign-in/email", "sign-up/email", "verify-email", "send-verification-email", "request-password-reset", "reset-password",
];

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname.replace("/api/auth/", "");
  if (!DEMO_ALLOWED.includes(path) && isDemoUser(await getUser(event))) throw demoReadOnly();
  return useAuth().handler(toWebRequest(event));
});
