<script setup lang="ts">
const state = defineModel<{ title: string; weddingDate: string; venue: string | null; totalBudget: number | null }>({ required: true });
</script>

<template>
  <UFormField label="Nama pernikahan" name="title" required>
    <UInput v-model="state.title" placeholder="Rani & Bayu" class="w-full" />
  </UFormField>
  <UFormField label="Tanggal" name="weddingDate" required>
    <DateInput :model-value="state.weddingDate" @update:model-value="(date) => { state.weddingDate = date ?? '' }" />
  </UFormField>
  <UFormField label="Lokasi" name="venue">
    <UInput v-model.nullable="state.venue" class="w-full" />
  </UFormField>
  <UFormField label="Total anggaran" name="totalBudget" required>
    <MoneyInput v-model="state.totalBudget" />
  </UFormField>
</template>
