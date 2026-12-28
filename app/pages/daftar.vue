<script setup lang="ts">
import { z } from "zod";
import { safeNext } from "~~/shared/redirect";
import { INVITE_HEADER, inviteTokenFrom } from "~~/shared/signup";

const route = useRoute();
const next = safeNext(route.query.next);
const inviteToken = inviteTokenFrom(next);
const schema = z.object({
  name: z.string().trim().min(1, "Wajib diisi").max(80),
  email: z.email("Email tidak valid"),
  password: z.string().min(8, "Minimal 8 karakter").max(128),
});
const state = reactive({ name: "", email: "", password: "" });
const failure = ref("");
const sent = ref(false);

async function submit() {
  failure.value = "";
  const { error } = await useAuthClient().signUp.email({ ...state, callbackURL: next }, { headers: inviteToken ? { [INVITE_HEADER]: inviteToken } : {} });
  if (error) failure.value = authMessage(error);
  else sent.value = true;
}
</script>

<template>
  <AuthShell v-if="sent" title="Cek email kamu">
    <CheckEmail :email="state.email" :next="next" />
  </AuthShell>
  <AuthShell v-else title="Buat akun" :description="inviteToken ? undefined : 'Akun baru hanya untuk yang diundang. Kalau punya link undangan, buka link itu dulu.'">
    <UForm :schema="schema" :state="state" class="space-y-4" method="post" @submit="submit">
      <UAlert v-if="failure" color="error" variant="subtle" :title="failure" />
      <UFormField label="Nama" name="name">
        <UInput v-model="state.name" size="lg" autocomplete="name" class="w-full" />
      </UFormField>
      <UFormField label="Email" name="email">
        <UInput v-model="state.email" size="lg" type="email" autocomplete="email" class="w-full" />
      </UFormField>
      <UFormField label="Password" name="password" help="Minimal 8 karakter">
        <PasswordInput v-model="state.password" autocomplete="new-password" />
      </UFormField>
      <UButton type="submit" block size="lg" loading-auto>Buat akun</UButton>
    </UForm>
    <p class="mt-6 text-sm">
      Sudah punya akun?
      <ULink :to="{ path: '/masuk', query: route.query }" class="text-primary">Masuk</ULink>
    </p>
  </AuthShell>
</template>
