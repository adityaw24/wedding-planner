<script setup lang="ts">
import { daysBetween, today } from "~~/shared/dates";

const { id, request, wedding } = useWedding();
await request;
if (!wedding.value) {
  throw createError({ statusCode: request.error.value?.statusCode ?? 500, message: "Pernikahan tidak bisa dibuka", fatal: true });
}
useHead({ title: () => `${wedding.value?.title ?? ""} · Wedding Planner` });

const now = today();
const pages: { label: string; icon: string; to: string; tone?: PageName }[] = [
  { label: "Ringkasan", icon: "i-lucide-house", to: `/w/${id}` },
  { label: "Tugas", icon: "i-lucide-list-checks", to: `/w/${id}/tugas`, tone: "tugas" },
  { label: "Budget", icon: "i-lucide-wallet", to: `/w/${id}/budget`, tone: "budget" },
  { label: "Vendor", icon: "i-lucide-store", to: `/w/${id}/vendor`, tone: "vendor" },
  { label: "Tamu", icon: "i-lucide-users", to: `/w/${id}/tamu`, tone: "tamu" },
  { label: "Rundown", icon: "i-lucide-clock", to: `/w/${id}/rundown`, tone: "rundown" },
  { label: "Seserahan", icon: "i-lucide-gift", to: `/w/${id}/seserahan`, tone: "seserahan" },
];
const settings: (typeof pages)[number] = { label: "Pengaturan", icon: "i-lucide-settings", to: `/w/${id}/pengaturan`, tone: "pengaturan" };
// The bottom bar on phones has room for four pages; the rest are in the menu.
const quick = pages.filter((page) => ["Ringkasan", "Tugas", "Budget", "Tamu"].includes(page.label));
const menuOpen = ref(false);
</script>

<template>
  <UDashboardGroup storage-key="planner">
    <!-- The sidebar stays dark in both color modes. -->
    <UDashboardSidebar
      v-model:open="menuOpen"
      :ui="{ root: 'dark border-none bg-nila-950', content: 'dark bg-nila-950', header: 'h-auto pt-6 pb-4 max-sm:min-[375px]:pt-14', footer: 'pb-5' }"
    >
      <template #header>
        <NuxtLink :to="`/w/${id}`" class="min-w-0">
          <span class="block font-display text-2xl leading-tight text-white">{{ wedding?.title }}</span>
          <span v-if="wedding" class="mt-1 block text-sm text-kunyit-300">{{ countdown(daysBetween(now, wedding.weddingDate)) }}</span>
        </NuxtLink>
      </template>
      <nav class="space-y-1" aria-label="Menu">
        <NuxtLink
          v-for="page in [...pages, settings]" :key="page.to" :to="page.to" exact-active-class="bg-white/15 !text-white"
          class="flex items-center gap-3 rounded-lg px-2 py-2 font-medium text-white/80 outline-kunyit-300 hover:bg-white/5 hover:text-white focus-visible:outline-2"
        >
          <span class="grid size-8 shrink-0 place-items-center rounded-lg" :class="page.tone ? PAGE_TONES[page.tone] : 'bg-white text-nila-700'"><UIcon :name="page.icon" class="size-4.5" /></span>{{ page.label }}
        </NuxtLink>
      </nav>
      <template #footer>
        <UButton to="/" color="neutral" variant="ghost" icon="i-lucide-arrow-left" class="flex-1 text-white/80">Semua pernikahan</UButton>
        <UColorModeButton class="text-white/80" />
      </template>
    </UDashboardSidebar>
    <NuxtPage />
    <nav class="fixed inset-x-0 bottom-0 z-10 flex border-t border-default bg-default px-2 pb-[max(env(safe-area-inset-bottom),0.75rem)] min-[375px]:px-5 lg:hidden" aria-label="Menu utama">
      <NuxtLink
        v-for="page in quick" :key="page.to" :to="page.to" exact-active-class="!text-primary font-semibold"
        class="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted"
      >
        <UIcon :name="page.icon" class="size-5" />{{ page.label }}
      </NuxtLink>
      <button type="button" class="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted" @click="menuOpen = true">
        <UIcon name="i-lucide-menu" class="size-5" />Lainnya
      </button>
    </nav>
  </UDashboardGroup>
</template>
