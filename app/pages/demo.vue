<script setup lang="ts">
import { isDemoUser } from "~~/shared/demo";

const me = useMe();
const failure = ref("");

async function openDemo() {
  failure.value = "";
  // Never replaces the session of someone who is signed in to their own account.
  if (me.value && !isDemoUser(me.value)) return navigateTo("/");
  try {
    const { weddingId } = await $fetch<{ weddingId: string }>("/api/demo", { method: "POST" });
    await navigateTo(`/w/${weddingId}`, { external: true, replace: true });
  } catch (error) {
    failure.value = (error as { data?: { message?: string } }).data?.message ?? "Demo belum bisa dibuka. Cek koneksi lalu coba lagi.";
  }
}
onMounted(openDemo);
</script>

<template>
  <AuthShell title="Membuka demo" description="Contoh pernikahan dengan data karangan. Semua halaman bisa dilihat, tanpa bisa diubah.">
    <div v-if="failure" class="space-y-4">
      <UAlert color="error" variant="subtle" :title="failure" />
      <UButton block size="lg" loading-auto @click="openDemo">Coba lagi</UButton>
    </div>
    <p v-else class="flex items-center gap-3 text-muted"><UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />Tunggu sebentar.</p>
  </AuthShell>
</template>
