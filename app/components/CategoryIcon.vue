<script setup lang="ts">
defineProps<{ category: string }>();
</script>

<template>
  <span class="grid size-10 shrink-0 place-items-center rounded-xl" :class="categoryTint(category)">
    <UIcon :name="categoryIcon(category)" class="size-5" />
  </span>
</template>
