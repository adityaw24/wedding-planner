const GUEST_ONLY = ["/masuk", "/daftar"];
const PUBLIC = [...GUEST_ONLY, "/lupa-password", "/reset-password", "/verifikasi", "/demo"];

export default defineNuxtRouteMiddleware(async (to) => {
  const me = useMe();
  if (!me.value) me.value = (await useRequestFetch()<{ user: typeof me.value }>("/api/me")).user;
  if (me.value) return GUEST_ONLY.includes(to.path) ? navigateTo("/") : undefined;
  if (PUBLIC.includes(to.path) || to.path.startsWith("/gabung/") || to.path.startsWith("/rundown/")) return;
  return navigateTo({ path: "/masuk", query: to.fullPath === "/" ? {} : { next: to.fullPath } });
});
