<script setup lang="ts">
const props = defineProps<{ title: string; description?: string }>();
useHead({ title: () => `${props.title} · Wedding Planner` });
</script>

<template>
  <main class="min-h-dvh grid place-items-center p-6">
    <div class="w-full max-w-sm">
      <p class="text-sm font-medium text-primary">Wedding Planner</p>
      <h1 class="mt-2 text-2xl font-semibold">{{ title }}</h1>
      <p v-if="description" class="mt-2 text-muted">{{ description }}</p>
      <div class="mt-8"><slot /></div>
    </div>
  </main>
</template>
