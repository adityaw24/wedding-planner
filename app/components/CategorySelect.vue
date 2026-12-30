<script setup lang="ts">
import type { BudgetItem, Task, Vendor } from "~/types";
import { CATEGORIES, MAX_CATEGORY_LENGTH } from "~~/shared/constants";

// A category of the couple's own exists as long as a task, vendor or budget line uses it,
// so there is no list to manage.
const model = defineModel<string | null>();
const lists = [useResource<Task>("tasks"), useResource<Vendor>("vendors"), useResource<BudgetItem>("budget")];
const options = computed(() => {
  const own = new Set([...lists.flatMap((list) => list.items.value.map((i) => i.category)), ...(model.value ? [model.value] : [])]);
  for (const category of CATEGORIES) own.delete(category);
  return [...CATEGORIES, ...[...own].sort((a, b) => a.localeCompare(b, "id"))];
});
</script>

<template>
  <CreatableSelect v-model="model" :options="options" noun="kategori" :max-length="MAX_CATEGORY_LENGTH" />
</template>
