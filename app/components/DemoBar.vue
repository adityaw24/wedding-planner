<script setup lang="ts">
import { isDemoUser } from "~~/shared/demo";

const me = useMe();
async function leave() {
  await useAuthClient().signOut();
  await navigateTo("/daftar", { external: true });
}
</script>

<template>
  <div v-if="isDemoUser(me)" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-nila-950 px-4 py-3 text-white dark:bg-white dark:text-nila-950">
    <p><strong>Mode demo.</strong> Data karangan, hanya bisa dilihat.</p>
    <UButton class="bg-kunyit-300 text-nila-950 hover:bg-kunyit-200" loading-auto @click="leave">Buat akun sendiri</UButton>
  </div>
</template>
