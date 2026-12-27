<script setup lang="ts">
defineProps<{ stats: { label: string; value: string; alert?: boolean }[] }>();
</script>

<template>
  <dl class="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 border-b border-default pb-6">
    <div v-for="stat in stats" :key="stat.label">
      <dt class="text-sm text-muted">{{ stat.label }}</dt>
      <dd class="mt-1 text-lg sm:text-xl font-semibold tabular-nums" :class="stat.alert && 'text-error'">{{ stat.value }}</dd>
    </div>
  </dl>
</template>
