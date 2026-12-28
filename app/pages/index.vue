<script setup lang="ts">
import { ROLE_LABELS, type Role } from "~~/shared/constants";
import { isDemoUser } from "~~/shared/demo";
import { createWeddingSchema } from "~~/shared/schemas";

type Summary = {
  id: string; title: string; weddingDate: string; venue: string | null; role: Role; totalBudget: number;
  tasks: number; tasksDone: number; vendors: number; vendorsBooked: number; paid: number; invited: number; coming: number;
};
const me = useMe();
const send = useApi();
const { data: weddings, error } = await useFetch<Summary[]>("/api/weddings", { default: () => [] });

const tiles = (w: Summary) => [
  { tone: "tugas" as const, icon: "i-lucide-list-checks", label: "Tugas selesai", value: `${w.tasksDone} dari ${w.tasks}`, sub: `${w.tasks - w.tasksDone} tugas masih terbuka`, done: w.tasksDone, total: w.tasks },
  { tone: "budget" as const, icon: "i-lucide-wallet", label: "Sudah dibayar", value: formatRupiah(w.paid), sub: `dari anggaran ${formatRupiah(w.totalBudget)}`, done: w.paid, total: w.totalBudget },
  { tone: "vendor" as const, icon: "i-lucide-store", label: "Vendor deal", value: String(w.vendorsBooked), sub: `dari ${w.vendors} vendor`, done: w.vendorsBooked, total: w.vendors },
  { tone: "tamu" as const, icon: "i-lucide-users", label: "Tamu hadir", value: String(w.coming), sub: `dari ${w.invited} orang diundang`, done: w.coming, total: w.invited },
];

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
  <main class="min-h-dvh bg-page">
    <div class="w-full p-5 max-sm:pt-14 sm:px-8 lg:px-12 lg:py-8">
      <div class="flex items-center justify-between gap-4">
        <p class="font-semibold text-primary">Wedding Planner</p>
        <div class="flex items-center gap-1">
          <UColorModeButton />
          <UButton color="neutral" variant="ghost" icon="i-lucide-log-out" @click="signOut">Keluar</UButton>
        </div>
      </div>
      <DemoBar class="mt-6" />
      <div class="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-muted">Halo, {{ me?.name }}</p>
          <h1 class="font-display text-4xl text-highlighted">Pernikahan</h1>
        </div>
        <UButton v-if="weddings.length && !isDemoUser(me)" size="lg" icon="i-lucide-plus" @click="open = true">Buat pernikahan</UButton>
      </div>
      <UAlert v-if="error" class="mt-6" color="error" variant="subtle" title="Data gagal dimuat. Muat ulang halaman ini." />
      <div v-else-if="!weddings.length" class="sheet mt-8">
        <EmptyState icon="i-lucide-heart" title="Mulai dari tanggalnya" text="Isi tanggal pernikahan, lalu checklist tugas dibuat mundur dari hari itu.">
          <UButton size="lg" icon="i-lucide-plus" @click="open = true">Buat pernikahan</UButton>
        </EmptyState>
      </div>
      <ul v-else class="mt-6 grid grid-cols-1 gap-x-6 gap-y-10" :class="{ 'xl:grid-cols-2': weddings.length > 1 }">
        <li v-for="wedding in weddings" :key="wedding.id">
          <div class="grid grid-cols-2 gap-3 sm:gap-4" :class="{ 'xl:grid-cols-12': weddings.length === 1 }">
            <NuxtLink :to="`/w/${wedding.id}`" class="col-span-full rounded-3xl outline-offset-4 outline-primary focus-visible:outline-2" :class="{ 'xl:col-span-8 xl:row-span-2': weddings.length === 1 }">
              <WeddingHero class="h-full" :title="wedding.title" :date="wedding.weddingDate" :venue="wedding.venue" :large="weddings.length === 1" />
            </NuxtLink>
            <StatTile
              v-for="(tile, i) in tiles(wedding)" :key="tile.tone" v-bind="tile" :to="`/w/${wedding.id}/${tile.tone}`"
              :class="[i < 2 ? 'max-sm:col-span-full' : '', weddings.length > 1 ? '' : i < 2 ? 'xl:col-span-4' : 'xl:col-span-6']"
            />
          </div>
          <p v-if="wedding.role !== 'owner'" class="mt-2 px-2 text-sm text-muted">Akses: {{ ROLE_LABELS[wedding.role] }}</p>
        </li>
      </ul>
    </div>
    <FormModal v-model:open="open" title="Buat pernikahan" :schema="createWeddingSchema" :state="state" :save="create">
      <WeddingFields :model-value="state" />
      <USwitch v-model="state.useTemplate" label="Isi checklist otomatis" description="Tugas umum dengan tenggat dihitung mundur dari tanggal pernikahan." />
    </FormModal>
  </main>
</template>
