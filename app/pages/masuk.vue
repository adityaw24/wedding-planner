<script setup lang="ts">
import { z } from "zod";
import { safeNext } from "~~/shared/redirect";

const route = useRoute();
const next = safeNext(route.query.next);
const schema = z.object({ email: z.email("Email tidak valid"), password: z.string().min(1, "Wajib diisi") });
const state = reactive({ email: "", password: "" });
const failure = ref("");

async function submit() {
  failure.value = "";
  const { error } = await useAuthClient().signIn.email({ ...state });
  if (error) failure.value = authMessage(error);
  else await navigateTo(next, { external: true });
}
</script>

<template>
  <AuthShell title="Masuk">
    <UForm :schema="schema" :state="state" class="space-y-4" method="post" @submit="submit">
      <UAlert v-if="failure" color="error" variant="subtle" :title="failure" />
      <UFormField label="Email" name="email">
        <UInput v-model="state.email" type="email" autocomplete="email" class="w-full" />
      </UFormField>
      <UFormField label="Password" name="password">
        <UInput v-model="state.password" type="password" autocomplete="current-password" class="w-full" />
      </UFormField>
      <UButton type="submit" block loading-auto>Masuk</UButton>
    </UForm>
    <div class="mt-6 flex justify-between text-sm">
      <ULink :to="{ path: '/daftar', query: route.query }" class="text-primary">Buat akun</ULink>
      <ULink to="/lupa-password">Lupa password</ULink>
    </div>
  </AuthShell>
</template>
