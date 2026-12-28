<script setup lang="ts">
import { safeNext } from "~~/shared/redirect";

const route = useRoute();
const token = String(route.query.token ?? "");
const next = safeNext(route.query.next);
const failed = ref(!token);
useHead({ meta: [{ name: "referrer", content: "no-referrer" }] });

// Runs in the browser only, so mail scanners that just fetch the link do not use it up.
onMounted(async () => {
  if (!token) return;
  const { error } = await useAuthClient().verifyEmail({ query: { token } });
  if (error) failed.value = true;
  else await navigateTo(next, { external: true });
});
</script>

<template>
  <AuthShell v-if="failed" title="Link tidak berlaku" description="Link sudah kedaluwarsa atau tidak lengkap. Masuk dengan email dan password kamu untuk meminta link baru.">
    <UButton block size="lg" :to="{ path: '/masuk', query: next === '/' ? {} : { next } }">Ke halaman masuk</UButton>
  </AuthShell>
  <AuthShell v-else title="Mengaktifkan akun">
    <p class="flex items-center gap-3 text-muted"><UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />Tunggu sebentar.</p>
  </AuthShell>
</template>
