<script setup lang="ts">
const props = defineProps<{ title: string; description?: string }>();
useHead({ title: () => `${props.title} · Wedding Planner` });
</script>

<template>
  <main class="grid min-h-dvh grid-rows-[auto_1fr] bg-page lg:grid-cols-2 lg:grid-rows-1">
    <div class="relative overflow-hidden bg-kertas-600 px-6 py-8 text-white sm:px-10 lg:flex lg:max-h-dvh lg:flex-col lg:p-14 lg:pr-0 lg:pb-0">
      <img src="/penjor.svg" alt="" width="720" height="620" class="order-last object-contain object-right-bottom max-lg:absolute max-lg:-right-8 max-lg:bottom-0 max-lg:h-36 max-lg:w-auto lg:min-h-0 lg:w-full lg:flex-1">
      <div class="relative max-lg:max-w-3/5 lg:pr-14">
        <p class="font-semibold text-kunyit-300">Wedding Planner</p>
        <p class="mt-2 font-display text-2xl leading-tight text-balance lg:mt-4 lg:text-6xl">Dari lamaran sampai sah, semua tercatat.</p>
        <p class="mt-5 hidden max-w-md text-lg text-white lg:block">Tugas, budget, vendor, dan tamu di satu tempat, dikerjakan bareng pasangan dan keluarga.</p>
      </div>
    </div>
    <div class="relative grid place-items-center px-6 py-10 max-lg:items-start">
      <UColorModeButton class="absolute top-4 right-4" size="lg" />
      <div class="w-full max-w-sm">
        <h1 class="font-display text-3xl text-highlighted">{{ title }}</h1>
        <p v-if="description" class="mt-2 text-muted">{{ description }}</p>
        <div class="mt-8"><slot /></div>
      </div>
    </div>
  </main>
</template>
