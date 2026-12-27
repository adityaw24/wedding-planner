<script setup lang="ts">
const { id, request, wedding } = useWedding();
await request;
if (!wedding.value) {
  throw createError({ statusCode: request.error.value?.statusCode ?? 500, message: "Pernikahan tidak bisa dibuka", fatal: true });
}
useHead({ title: () => `${wedding.value?.title ?? ""} · Wedding Planner` });

const links = [
  { label: "Ringkasan", icon: "i-lucide-layout-dashboard", to: `/w/${id}`, exact: true },
  { label: "Tugas", icon: "i-lucide-list-checks", to: `/w/${id}/tugas` },
  { label: "Budget", icon: "i-lucide-wallet", to: `/w/${id}/budget` },
  { label: "Vendor", icon: "i-lucide-store", to: `/w/${id}/vendor` },
  { label: "Tamu", icon: "i-lucide-users", to: `/w/${id}/tamu` },
  { label: "Pengaturan", icon: "i-lucide-settings", to: `/w/${id}/pengaturan` },
];
</script>

<template>
  <UDashboardGroup storage-key="planner">
    <UDashboardSidebar>
      <template #header>
        <NuxtLink :to="`/w/${id}`" class="truncate font-semibold">{{ wedding?.title }}</NuxtLink>
      </template>
      <UNavigationMenu :items="links" orientation="vertical" />
      <template #footer>
        <UButton to="/" color="neutral" variant="ghost" icon="i-lucide-arrow-left" block class="justify-start">Semua pernikahan</UButton>
      </template>
    </UDashboardSidebar>
    <NuxtPage />
  </UDashboardGroup>
</template>
