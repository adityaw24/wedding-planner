<script setup lang="ts">
import type { Category } from "~~/shared/constants";

defineProps<{ category: Category }>();
</script>

<template>
  <span class="grid size-10 shrink-0 place-items-center rounded-xl" :class="CATEGORY_TINTS[category]">
    <UIcon :name="CATEGORY_ICONS[category]" class="size-5" />
  </span>
</template>
