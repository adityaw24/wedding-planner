<script setup lang="ts">
import type { Category } from "~~/shared/constants";

defineProps<{ category: Category }>();
</script>

<template>
  <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
    <UIcon :name="CATEGORY_ICONS[category]" class="size-4.5" />
  </span>
</template>
