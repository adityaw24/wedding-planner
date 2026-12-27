<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number; message?: string } }>();
const message = computed(() =>
  props.error.statusCode === 404 ? "Halaman tidak ditemukan, atau kamu tidak punya akses." : "Terjadi kesalahan. Coba lagi.",
);
</script>

<template>
  <UApp>
    <main class="min-h-dvh grid place-content-center gap-4 p-6 text-center">
      <h1 class="text-2xl font-semibold">{{ message }}</h1>
      <UButton class="justify-self-center" @click="clearError({ redirect: '/' })">Ke halaman utama</UButton>
    </main>
  </UApp>
</template>
