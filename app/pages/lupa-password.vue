<script setup lang="ts">
import { z } from "zod";

const schema = z.object({ email: z.email("Email tidak valid") });
const state = reactive({ email: "" });
const failure = ref("");
const sent = ref(false);

async function submit() {
  failure.value = "";
  const { error } = await useAuthClient().requestPasswordReset({ email: state.email });
  if (error) failure.value = authMessage(error);
  else sent.value = true;
}
</script>

<template>
  <AuthShell title="Lupa password" description="Kami kirim link untuk membuat password baru.">
    <UAlert v-if="sent" color="success" variant="subtle" title="Kalau email itu terdaftar, link sudah dikirim. Cek kotak masuk dan spam." />
    <UForm v-else :schema="schema" :state="state" class="space-y-4" method="post" @submit="submit">
      <UAlert v-if="failure" color="error" variant="subtle" :title="failure" />
      <UFormField label="Email" name="email">
        <UInput v-model="state.email" size="lg" type="email" autocomplete="email" class="w-full" />
      </UFormField>
      <UButton type="submit" block size="lg" loading-auto>Kirim link</UButton>
    </UForm>
    <ULink to="/masuk" class="mt-6 inline-block text-sm text-primary">Kembali ke halaman masuk</ULink>
  </AuthShell>
</template>
