<script setup lang="ts">
import { ROLE_LABELS, type Role } from "~~/shared/constants";
import { createWeddingSchema } from "~~/shared/schemas";

type Summary = {
  id: string; title: string; weddingDate: string; venue: string | null; role: Role; totalBudget: number;
  tasks: number; tasksDone: number; vendors: number; vendorsBooked: number; paid: number; invited: number; coming: number;
};
const me = useMe();
const send = useApi();
const { data: weddings, error } = await useFetch<Summary[]>("/api/weddings", { default: () => [] });

const figures = (w: Summary) => [
  { label: "Tugas selesai", icon: "i-lucide-list-checks", page: "tugas", tone: "bg-janur-300 text-pandan-950", value: String(w.tasksDone), of: `dari ${w.tasks} tugas` },
  { label: "Sudah dibayar", icon: "i-lucide-wallet", page: "budget", tone: "bg-pandan-600 text-white", value: formatRupiah(w.paid), of: `dari anggaran ${formatRupiah(w.totalBudget)}` },
  { label: "Vendor deal", icon: "i-lucide-store", page: "vendor", tone: "bg-sepatu-600 text-white", value: String(w.vendorsBooked), of: `dari ${w.vendors} vendor` },
  { label: "Tamu hadir", icon: "i-lucide-users", page: "tamu", tone: "bg-janur-50 text-pandan-950", value: String(w.coming), of: `dari ${w.invited} orang diundang` },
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
    <div class="w-full p-5 sm:px-8 lg:px-12 lg:py-8">
      <div class="flex items-center justify-between gap-4">
        <p class="font-semibold text-primary">Wedding Planner</p>
        <div class="flex items-center gap-1">
          <UColorModeButton />
          <UButton color="neutral" variant="ghost" icon="i-lucide-log-out" @click="signOut">Keluar</UButton>
        </div>
      </div>
      <div class="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-muted">Halo, {{ me?.name }}</p>
          <h1 class="font-display text-4xl text-highlighted">Pernikahan</h1>
        </div>
        <UButton v-if="weddings.length" size="lg" icon="i-lucide-plus" @click="open = true">Buat pernikahan</UButton>
      </div>
      <UAlert v-if="error" class="mt-6" color="error" variant="subtle" title="Data gagal dimuat. Muat ulang halaman ini." />
      <div v-else-if="!weddings.length" class="sheet mt-8">
        <EmptyState icon="i-lucide-heart" title="Mulai dari tanggalnya" text="Isi tanggal pernikahan, lalu checklist tugas dibuat mundur dari hari itu.">
          <UButton size="lg" icon="i-lucide-plus" @click="open = true">Buat pernikahan</UButton>
        </EmptyState>
      </div>
      <ul v-else class="mt-6 grid gap-x-6 gap-y-10" :class="{ 'xl:grid-cols-2': weddings.length > 1 }">
        <li v-for="wedding in weddings" :key="wedding.id">
          <NuxtLink :to="`/w/${wedding.id}`" class="block rounded-3xl outline-offset-4 outline-primary focus-visible:outline-2">
            <WeddingHero :title="wedding.title" :date="wedding.weddingDate" :venue="wedding.venue" :large="weddings.length === 1" />
          </NuxtLink>
          <ul class="mt-4 grid gap-4 sm:grid-cols-2" :class="{ 'xl:grid-cols-4': weddings.length === 1 }">
            <li v-for="figure in figures(wedding)" :key="figure.page">
              <NuxtLink :to="`/w/${wedding.id}/${figure.page}`" class="flex h-full items-start justify-between gap-4 rounded-2xl p-5 outline-offset-4 outline-primary hover:brightness-95 focus-visible:outline-2" :class="figure.tone">
                <span class="min-w-0">
                  <span class="block font-medium">{{ figure.label }}</span>
                  <span class="mt-1 block font-display text-4xl">{{ figure.value }}</span>
                  <span class="mt-1 block text-sm">{{ figure.of }}</span>
                </span>
                <UIcon :name="figure.icon" class="size-7 shrink-0" />
              </NuxtLink>
            </li>
          </ul>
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
