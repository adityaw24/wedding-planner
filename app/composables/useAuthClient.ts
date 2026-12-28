import { createAuthClient } from "better-auth/vue";

let client: ReturnType<typeof createAuthClient> | undefined;

/** Browser only: call it from event handlers. */
export function useAuthClient() {
  return (client ??= createAuthClient());
}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau password salah.",
  INVALID_TOKEN: "Link sudah tidak berlaku. Minta link baru.",
};

export function authMessage(error: { code?: string; status?: number }) {
  if (error.status === 429) return "Terlalu banyak percobaan. Coba lagi nanti.";
  return MESSAGES[error.code ?? ""] ?? "Gagal memproses. Coba lagi.";
}
