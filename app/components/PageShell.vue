<script setup lang="ts">
defineProps<{ title: string; error?: unknown }>();
</script>

<template>
  <UDashboardPanel>
    <template #header>
      <UDashboardNavbar :title="title">
        <template #right><slot name="actions" /></template>
      </UDashboardNavbar>
    </template>
    <template #body>
      <UAlert v-if="error" color="error" variant="subtle" title="Data gagal dimuat. Muat ulang halaman ini." />
      <slot v-else />
    </template>
  </UDashboardPanel>
</template>
