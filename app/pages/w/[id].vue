<script setup lang="ts">
import { daysBetween, today } from "~~/shared/dates";

const { id, request, wedding } = useWedding();
await request;
if (!wedding.value) {
  throw createError({ statusCode: request.error.value?.statusCode ?? 500, message: "Pernikahan tidak bisa dibuka", fatal: true });
}
useHead({ title: () => `${wedding.value?.title ?? ""} · Wedding Planner` });

const now = today();
const pages = [
  { label: "Ringkasan", icon: "i-lucide-house", to: `/w/${id}` },
  { label: "Tugas", icon: "i-lucide-list-checks", to: `/w/${id}/tugas` },
  { label: "Budget", icon: "i-lucide-wallet", to: `/w/${id}/budget` },
  { label: "Vendor", icon: "i-lucide-store", to: `/w/${id}/vendor` },
  { label: "Tamu", icon: "i-lucide-users", to: `/w/${id}/tamu` },
];
const settings = { label: "Pengaturan", icon: "i-lucide-settings", to: `/w/${id}/pengaturan` };
</script>

<template>
  <UDashboardGroup storage-key="planner">
    <!-- The sidebar stays dark green in both color modes. -->
    <UDashboardSidebar
      :ui="{ root: 'dark border-none bg-pandan-900', content: 'dark bg-pandan-900', header: 'h-auto pt-6 pb-4', footer: 'pb-5' }"
    >
      <template #header>
        <NuxtLink :to="`/w/${id}`" class="min-w-0">
          <span class="block font-display text-2xl leading-tight text-white">{{ wedding?.title }}</span>
          <span v-if="wedding" class="mt-1 block text-sm text-janur-300">{{ countdown(daysBetween(now, wedding.weddingDate)) }}</span>
        </NuxtLink>
      </template>
      <nav class="space-y-1" aria-label="Menu">
        <NuxtLink
          v-for="page in [...pages, settings]" :key="page.to" :to="page.to" exact-active-class="bg-white/10 !text-janur-300"
          class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-white/80 outline-janur-300 hover:bg-white/5 hover:text-white focus-visible:outline-2"
        >
          <UIcon :name="page.icon" class="size-5 shrink-0" />{{ page.label }}
        </NuxtLink>
      </nav>
      <template #footer>
        <UButton to="/" color="neutral" variant="ghost" icon="i-lucide-arrow-left" class="flex-1 text-white/80">Semua pernikahan</UButton>
        <UColorModeButton class="text-white/80" />
      </template>
    </UDashboardSidebar>
    <NuxtPage />
    <nav class="fixed inset-x-0 bottom-0 z-10 flex border-t border-default bg-default pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Menu utama">
      <NuxtLink
        v-for="page in pages" :key="page.to" :to="page.to" exact-active-class="!text-primary font-semibold"
        class="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted"
      >
        <UIcon :name="page.icon" class="size-5" />{{ page.label }}
      </NuxtLink>
    </nav>
  </UDashboardGroup>
</template>
