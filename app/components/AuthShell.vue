<script setup lang="ts">
const props = defineProps<{ title: string; description?: string }>();
useHead({ title: () => `${props.title} · Wedding Planner` });
</script>

<template>
  <main class="grid min-h-dvh grid-rows-[auto_1fr] bg-page lg:grid-cols-2 lg:grid-rows-1">
    <div class="relative overflow-hidden bg-pandan-900 px-6 py-8 text-white sm:px-10 lg:flex lg:flex-col lg:justify-end lg:p-14">
      <div class="kawung absolute inset-0 text-janur-300/25 lg:[mask-size:112px_112px]" aria-hidden="true" />
      <div class="absolute inset-0 bg-linear-to-t from-pandan-900 via-pandan-900/80 to-pandan-900/10 max-lg:bg-linear-to-r" aria-hidden="true" />
      <div class="relative">
        <p class="font-semibold text-janur-300">Wedding Planner</p>
        <p class="mt-2 font-display text-2xl leading-tight text-balance lg:mt-4 lg:text-6xl">Dari lamaran sampai sah, semua tercatat.</p>
        <p class="mt-5 hidden max-w-md text-lg text-white/80 lg:block">Tugas, budget, vendor, dan tamu di satu tempat, dikerjakan bareng pasangan dan keluarga.</p>
      </div>
    </div>
    <div class="grid place-items-center px-6 py-10 max-lg:items-start">
      <div class="w-full max-w-sm">
        <h1 class="font-display text-3xl text-highlighted">{{ title }}</h1>
        <p v-if="description" class="mt-2 text-muted">{{ description }}</p>
        <div class="mt-8"><slot /></div>
      </div>
    </div>
  </main>
</template>
