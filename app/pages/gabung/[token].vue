<script setup lang="ts">
import { ROLE_LABELS, type Role } from "~~/shared/constants";

const route = useRoute();
const token = encodeURIComponent(String(route.params.token));
const me = useMe();
const send = useApi();
const { data: invite } = await useFetch<{ title: string; role: Role }>(`/api/invites/${token}`);

async function accept() {
  try {
    const { weddingId } = await send<{ weddingId: string }>("POST", `/api/invites/${token}/accept`);
    await navigateTo(`/w/${weddingId}`);
  } catch {
    // useApi already showed the message.
  }
}
</script>

<template>
  <AuthShell v-if="!invite" title="Link tidak berlaku" description="Link sudah dipakai atau kedaluwarsa. Minta link baru ke pemilik.">
    <UButton to="/">Ke halaman utama</UButton>
  </AuthShell>
  <AuthShell v-else :title="invite.title" :description="`Kamu diundang ikut mengatur pernikahan ini. Akses: ${ROLE_LABELS[invite.role]}.`">
    <UButton v-if="me" block loading-auto @click="accept">Gabung sebagai {{ me.name }}</UButton>
    <div v-else class="space-y-3">
      <UButton block :to="{ path: '/daftar', query: { next: route.fullPath } }">Buat akun</UButton>
      <UButton block variant="outline" :to="{ path: '/masuk', query: { next: route.fullPath } }">Sudah punya akun</UButton>
    </div>
  </AuthShell>
</template>
