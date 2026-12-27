<script setup lang="ts">
const model = defineModel<number | null | undefined>();
const text = computed({
  get: () => (model.value == null ? "" : model.value.toLocaleString("id-ID")),
  set: (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 13);
    model.value = digits ? Number(digits) : null;
  },
});
</script>

<template>
  <UInput v-model="text" inputmode="numeric" class="w-full" :ui="{ base: 'ps-10 tabular-nums' }">
    <template #leading><span class="text-sm text-muted">Rp</span></template>
  </UInput>
</template>
