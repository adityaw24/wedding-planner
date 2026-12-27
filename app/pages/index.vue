<script setup lang="ts">
import { ROLE_LABELS, type Role } from "~~/shared/constants";
import { daysBetween, today } from "~~/shared/dates";
import { createWeddingSchema } from "~~/shared/schemas";

type Summary = { id: string; title: string; weddingDate: string; venue: string | null; role: Role };
const me = useMe();
const send = useApi();
const { data: weddings, error } = await useFetch<Summary[]>("/api/weddings", { default: () => [] });

const open = ref(false);
const state = reactive({ title: "", weddingDate: "", venue: null as string | null, totalBudget: null as number | null, useTemplate: true });

async function create(values: object) {
  const { id } = await send<{ id: string }>("POST", "/api/weddings", values);
  await navigateTo(`/w/${id}`);
}
async function signOut() {
  await useAuthClient().signOut();
  await navigateTo("/masuk", { external: true });
}
</script>

<template>
  <main class="mx-auto w-full max-w-2xl p-6 sm:py-16">
    <div class="flex items-center justify-between gap-4">
      <p class="text-sm text-muted">{{ me?.name }}</p>
      <UButton color="neutral" variant="ghost" icon="i-lucide-log-out" @click="signOut">Keluar</UButton>
    </div>
    <div class="mt-6 flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-2xl font-semibold">Pernikahan</h1>
      <UButton icon="i-lucide-plus" @click="open = true">Buat pernikahan</UButton>
    </div>
    <UAlert v-if="error" class="mt-6" color="error" variant="subtle" title="Data gagal dimuat. Muat ulang halaman ini." />
    <p v-else-if="!weddings.length" class="mt-8 text-muted">
      Belum ada. Buat satu untuk mulai mengatur tugas, budget, vendor, dan tamu.
    </p>
    <ul v-else class="mt-6 divide-y divide-default border-y border-default">
      <li v-for="wedding in weddings" :key="wedding.id">
        <NuxtLink :to="`/w/${wedding.id}`" class="flex items-center justify-between gap-4 py-4 hover:text-primary">
          <span class="min-w-0">
            <span class="block truncate font-medium">{{ wedding.title }}</span>
            <span class="text-sm text-muted">{{ formatDate(wedding.weddingDate) }}<template v-if="wedding.role !== 'owner'">, {{ ROLE_LABELS[wedding.role] }}</template></span>
          </span>
          <span class="shrink-0 text-sm tabular-nums">{{ countdown(daysBetween(today(), wedding.weddingDate)) }}</span>
        </NuxtLink>
      </li>
    </ul>
    <FormModal v-model:open="open" title="Buat pernikahan" :schema="createWeddingSchema" :state="state" :save="create">
      <WeddingFields :model-value="state" />
      <USwitch v-model="state.useTemplate" label="Isi checklist otomatis" description="Tugas umum dengan tenggat dihitung mundur dari tanggal pernikahan." />
    </FormModal>
  </main>
</template>
