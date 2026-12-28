<script setup lang="ts">
import { z } from "zod";
import { safeNext } from "~~/shared/redirect";

const route = useRoute();
const next = safeNext(route.query.next);
const schema = z.object({ email: z.email("Email tidak valid"), password: z.string().min(1, "Wajib diisi") });
const state = reactive({ email: "", password: "" });
const failure = ref("");
const unverified = ref(false);

async function submit() {
  failure.value = "";
  const { error } = await useAuthClient().signIn.email({ ...state });
  if (error?.code === "EMAIL_NOT_VERIFIED") unverified.value = true;
  else if (error) failure.value = authMessage(error);
  else await navigateTo(next, { external: true });
}
</script>

<template>
  <AuthShell v-if="unverified" title="Email belum diverifikasi" back @back="unverified = false">
    <CheckEmail :email="state.email" :next="next" />
  </AuthShell>
  <AuthShell v-else title="Masuk">
    <UForm :schema="schema" :state="state" class="space-y-4" method="post" @submit="submit">
      <UAlert v-if="failure" color="error" variant="subtle" :title="failure" />
      <UFormField label="Email" name="email">
        <UInput v-model="state.email" size="lg" type="email" autocomplete="email" class="w-full" />
      </UFormField>
      <UFormField label="Password" name="password">
        <PasswordInput v-model="state.password" autocomplete="current-password" />
      </UFormField>
      <UButton type="submit" block size="lg" loading-auto>Masuk</UButton>
    </UForm>
    <div class="mt-4 flex justify-between text-sm *:py-2">
      <ULink :to="{ path: '/daftar', query: route.query }" class="text-primary">Buat akun</ULink>
      <ULink to="/lupa-password">Lupa password</ULink>
    </div>
    <UButton to="/demo" block size="lg" color="neutral" variant="outline" icon="i-lucide-eye" class="mt-4">Lihat demo tanpa akun</UButton>
  </AuthShell>
</template>
