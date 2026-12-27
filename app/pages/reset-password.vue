<script setup lang="ts">
import { z } from "zod";

const token = String(useRoute().query.token ?? "");
const schema = z.object({ password: z.string().min(8, "Minimal 8 karakter").max(128) });
const state = reactive({ password: "" });
const failure = ref(token ? "" : "Link tidak lengkap. Minta link baru.");
const done = ref(false);
useHead({ meta: [{ name: "referrer", content: "no-referrer" }] });

async function submit() {
  failure.value = "";
  const { error } = await useAuthClient().resetPassword({ newPassword: state.password, token });
  if (error) failure.value = authMessage(error);
  else done.value = true;
}
</script>

<template>
  <AuthShell title="Password baru">
    <UAlert v-if="done" color="success" variant="subtle" title="Password sudah diganti." />
    <UForm v-else :schema="schema" :state="state" class="space-y-4" method="post" @submit="submit">
      <UAlert v-if="failure" color="error" variant="subtle" :title="failure" />
      <UFormField label="Password baru" name="password" help="Minimal 8 karakter">
        <UInput v-model="state.password" type="password" autocomplete="new-password" class="w-full" />
      </UFormField>
      <UButton type="submit" block loading-auto :disabled="!token">Simpan password</UButton>
    </UForm>
    <ULink to="/masuk" class="mt-6 inline-block text-sm text-primary">Ke halaman masuk</ULink>
  </AuthShell>
</template>
