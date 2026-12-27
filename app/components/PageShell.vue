<script setup lang="ts">
defineProps<{ title: string; error?: unknown }>();
</script>

<template>
  <UDashboardPanel :ui="{ root: 'bg-page', body: '*:shrink-0 gap-5 pb-28 sm:gap-6 lg:px-8 lg:pb-10' }">
    <template #header>
      <UDashboardNavbar :title="title" :ui="{ root: 'h-18 border-none lg:px-8', title: 'font-display text-2xl font-normal' }">
        <template #right><slot name="actions" /></template>
      </UDashboardNavbar>
    </template>
    <template #body>
      <UAlert v-if="error" color="error" variant="subtle" title="Data gagal dimuat. Muat ulang halaman ini." />
      <slot v-else />
    </template>
  </UDashboardPanel>
</template>
