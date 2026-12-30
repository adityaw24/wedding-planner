<script setup lang="ts">
// A dropdown that also takes a name that is not in the list yet.
const model = defineModel<string | null>();
// With an emptyLabel, the first entry of the list means "nothing chosen".
const props = defineProps<{ options: string[]; noun: string; maxLength: number; emptyLabel?: string }>();
const items = computed(() => props.emptyLabel ? [props.emptyLabel, ...props.options] : props.options);
const open = ref(false);
const selected = computed({
  get: () => model.value ?? undefined,
  // Empty has to be null: a missing value would leave the saved one unchanged.
  set: (value) => { model.value = !value || value === props.emptyLabel ? null : value; },
});
function create(typed: string) {
  const name = typed.trim().slice(0, props.maxLength).trim();
  // "venue" picks the existing "Venue" instead of making a second one.
  if (name) selected.value = items.value.find((item) => item.toLowerCase() === name.toLowerCase()) ?? name;
  // The menu stays open after a new entry, and would swallow what is typed next.
  open.value = false;
}
</script>

<template>
  <USelectMenu
    v-model="selected" v-model:open="open" :items="items" create-item="always" class="w-full" :placeholder="`Pilih atau buat ${noun}`"
    :search-input="{ placeholder: `Cari atau tulis ${noun} baru` }" @create="create"
  />
</template>
