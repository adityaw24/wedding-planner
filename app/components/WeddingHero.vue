<script setup lang="ts">
import { daysBetween, today } from "~~/shared/dates";

const props = defineProps<{ title: string; date: string; venue: string | null; large?: boolean }>();
const days = computed(() => daysBetween(today(), props.date));
</script>

<template>
  <div class="relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl bg-nila-600 p-6 text-white sm:p-8" :class="large ? 'min-h-96 lg:min-h-112 lg:p-12' : 'min-h-80 sm:min-h-72'">
    <img src="/penjor.svg" alt="" width="720" height="620" class="absolute right-0 bottom-0 h-36 w-auto min-[360px]:h-44 max-w-none max-sm:-right-12 sm:h-56" :class="large ? 'lg:h-[76%] 2xl:h-[96%]' : 'lg:h-[96%]'">
    <div class="relative sm:max-w-3/5 lg:max-w-1/2">
      <h2 class="font-display text-3xl leading-tight min-[360px]:text-4xl text-balance wrap-break-word" :class="large ? 'sm:text-5xl lg:text-6xl 2xl:text-7xl' : 'sm:text-5xl'">{{ title }}</h2>
      <p class="mt-3 text-white" :class="{ 'lg:text-lg': large }">{{ formatDate(date) }}<template v-if="venue">, {{ venue }}</template></p>
    </div>
    <p class="relative text-kunyit-300">
      <template v-if="days !== 0">
        <span class="block font-display text-6xl leading-none tabular-nums" :class="large ? 'sm:text-8xl 2xl:text-9xl' : 'sm:text-7xl'">{{ Math.abs(days).toLocaleString("id-ID") }}</span>
        <span class="mt-1 block text-lg">{{ days > 0 ? "hari lagi" : "hari lalu" }}</span>
      </template>
      <span v-else class="font-display text-5xl">Hari ini</span>
    </p>
  </div>
</template>
