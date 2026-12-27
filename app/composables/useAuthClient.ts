import { createAuthClient } from "better-auth/vue";

let client: ReturnType<typeof createAuthClient> | undefined;

/** Browser only: call it from event handlers. */
export function useAuthClient() {
  return (client ??= createAuthClient());
}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau password salah.",
  USER_ALREADY_EXISTS: "Email sudah terdaftar.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email sudah terdaftar.",
  SIGNUP_CLOSED: "Akun baru hanya bisa dibuat lewat link undangan. Minta link ke pemilik pernikahan.",
  INVALID_TOKEN: "Link sudah tidak berlaku. Minta link baru.",
};

export function authMessage(error: { code?: string; status?: number }) {
  if (error.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  return MESSAGES[error.code ?? ""] ?? "Gagal memproses. Coba lagi.";
}
