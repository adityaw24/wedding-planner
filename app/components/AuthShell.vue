<script setup lang="ts">
const props = defineProps<{ title: string; description?: string; back?: boolean }>();
defineEmits<{ back: [] }>();
useHead({ title: () => `${props.title} · Wedding Planner` });
</script>

<template>
  <!-- Phones: the form is a sheet that fills the screen below the headline. Upright tablets: headline and form
       in one centered column above the illustration. Wide screens: two halves. -->
  <main class="relative isolate flex min-h-dvh flex-col overflow-hidden bg-nila-600 md:landscape:grid md:landscape:grid-cols-2">
    <img
      src="/penjor.svg" alt="" width="720" height="620"
      class="absolute right-0 bottom-0 -z-10 h-[38dvh] w-auto max-w-none max-sm:top-6 max-sm:-right-10 max-sm:bottom-auto max-sm:h-40 md:landscape:right-1/2 md:landscape:h-[58dvh]"
    >
    <div class="px-6 pt-14 pb-8 text-white sm:mx-auto sm:w-full sm:max-w-lg sm:px-0 sm:pt-[12dvh] md:landscape:mx-0 md:landscape:max-w-none md:landscape:p-8 lg:landscape:p-14">
      <p class="font-semibold text-kunyit-300">Wedding Planner</p>
      <p class="mt-2 font-display text-2xl leading-tight text-balance min-[360px]:text-3xl max-sm:max-w-3/5 sm:text-5xl md:landscape:mt-4 md:landscape:text-4xl lg:landscape:text-5xl md:landscape:max-w-xl xl:landscape:text-6xl">Dari lamaran sampai sah, semua tercatat.</p>
      <p class="mt-4 hidden max-w-md text-lg sm:block md:max-lg:landscape:hidden">Semua persiapan di satu tempat, dikerjakan bareng pasangan dan keluarga.</p>
    </div>
    <div class="relative flex flex-1 flex-col rounded-t-3xl bg-page p-6 pb-10 sm:mx-auto sm:mb-10 sm:w-full sm:max-w-lg sm:flex-none sm:rounded-3xl sm:p-10 md:landscape:m-4 md:landscape:w-auto md:landscape:max-w-none md:landscape:justify-center">
      <div class="w-full md:landscape:mx-auto md:landscape:max-w-sm">
        <UButton v-if="back" color="neutral" variant="ghost" icon="i-lucide-arrow-left" class="mb-3 -ml-2.5" @click="$emit('back')">Kembali</UButton>
        <div class="flex items-center justify-between gap-4">
          <h1 class="font-display text-3xl text-highlighted sm:text-4xl">{{ title }}</h1>
          <UColorModeButton size="lg" class="shrink-0" />
        </div>
        <p v-if="description" class="mt-2 text-muted">{{ description }}</p>
        <div class="mt-6 sm:mt-8"><slot /></div>
      </div>
    </div>
  </main>
</template>
