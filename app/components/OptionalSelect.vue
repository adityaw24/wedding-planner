<script setup lang="ts">
// Select items cannot have an empty value, so "nothing chosen" needs a stand-in.
const NONE = "none";
const model = defineModel<string | null | undefined>();
const props = defineProps<{ items: { value: string; label: string }[]; emptyLabel: string }>();
const options = computed(() => [{ value: NONE, label: props.emptyLabel }, ...props.items]);
const selected = computed({
  get: () => model.value ?? NONE,
  set: (value: string) => { model.value = value === NONE ? null : value; },
});
</script>

<template>
  <USelect v-model="selected" :items="options" class="w-full" />
</template>
