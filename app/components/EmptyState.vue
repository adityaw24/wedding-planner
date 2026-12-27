<script setup lang="ts">
defineProps<{ icon: string; title: string; text?: string }>();
</script>

<template>
  <div class="flex flex-col items-center px-6 py-12 text-center">
    <span class="grid size-14 place-items-center rounded-full bg-primary/10 text-primary"><UIcon :name="icon" class="size-6" /></span>
    <p class="mt-4 font-display text-xl text-highlighted">{{ title }}</p>
    <p v-if="text" class="mt-1 max-w-sm text-muted">{{ text }}</p>
    <div class="mt-5"><slot /></div>
  </div>
</template>
