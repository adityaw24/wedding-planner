<script setup lang="ts">
import type { BudgetItem, Task, Vendor } from "~/types";
import { CATEGORIES, MAX_CATEGORY_LENGTH } from "~~/shared/constants";

// A category of the couple's own exists as long as a task, vendor or budget line uses it,
// so there is no list to manage.
const model = defineModel<string>();
const lists = [useResource<Task>("tasks"), useResource<Vendor>("vendors"), useResource<BudgetItem>("budget")];
const options = computed(() => {
  const own = new Set([...lists.flatMap((list) => list.items.value.map((i) => i.category)), ...(model.value ? [model.value] : [])]);
  for (const category of CATEGORIES) own.delete(category);
  return [...CATEGORIES, ...[...own].sort((a, b) => a.localeCompare(b, "id"))];
});
const open = ref(false);
function create(typed: string) {
  const name = typed.trim().slice(0, MAX_CATEGORY_LENGTH).trim();
  // "venue" picks the existing "Venue" instead of making a second one.
  if (name) model.value = options.value.find((o) => o.toLowerCase() === name.toLowerCase()) ?? name;
  // The menu stays open after a new entry, and would swallow what is typed next.
  open.value = false;
}
</script>

<template>
  <USelectMenu
    v-model="model" v-model:open="open" :items="options" create-item="always" class="w-full" placeholder="Pilih atau buat kategori"
    :search-input="{ placeholder: 'Cari atau tulis kategori baru' }" @create="create"
  />
</template>
