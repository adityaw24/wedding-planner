<script setup lang="ts">
import { daysBetween, today } from "~~/shared/dates";

const props = defineProps<{ title: string; date: string; venue: string | null }>();
const days = computed(() => daysBetween(today(), props.date));
</script>

<template>
  <div class="relative overflow-hidden rounded-2xl bg-pandan-900 text-white">
    <div class="kawung absolute inset-y-0 right-0 w-full text-janur-300/30 sm:w-3/5" aria-hidden="true" />
    <div class="absolute inset-0 bg-linear-to-r from-pandan-900 from-40% to-pandan-900/40" aria-hidden="true" />
    <div class="relative flex flex-wrap items-end justify-between gap-x-10 gap-y-6 p-6 sm:p-8">
      <div class="min-w-0">
        <h2 class="font-display text-3xl leading-tight text-balance sm:text-5xl">{{ title }}</h2>
        <p class="mt-3 text-white/80">{{ formatDate(date) }}<template v-if="venue">, {{ venue }}</template></p>
      </div>
      <p class="flex items-baseline gap-3 text-janur-300">
        <template v-if="days !== 0">
          <span class="font-display text-6xl leading-none tabular-nums sm:text-7xl">{{ Math.abs(days).toLocaleString("id-ID") }}</span>
          <span class="text-lg">{{ days > 0 ? "hari lagi" : "hari lalu" }}</span>
        </template>
        <span v-else class="font-display text-5xl">Hari ini</span>
      </p>
    </div>
  </div>
</template>
