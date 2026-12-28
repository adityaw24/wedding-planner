<script setup lang="ts">
import type { Task } from "~/types";

const props = defineProps<{ tasks: Task[]; from: string; weddingDate: string }>();
const SHOWN = 5;
const UPCOMING = ["bg-kunyit-300 text-kertas-950", "bg-jingga-400 text-kertas-950", "bg-anggrek-600 text-white"];

/** The next months that have tasks, up to the wedding. */
const months = computed(() => {
  const dated = props.tasks.filter((t) => t.dueDate && t.dueDate.slice(0, 7) >= props.from.slice(0, 7) && t.dueDate <= props.weddingDate);
  return [...Map.groupBy(dated, (t) => t.dueDate!.slice(0, 7))]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, SHOWN)
    .map(([month, list]) => {
      const open = list.filter((t) => !t.done);
      return { month, first: (open[0] ?? list[0]!).title, more: Math.max(open.length - 1, 0), done: !open.length };
    });
});
</script>

<template>
  <!-- A column on phones, a row on wide screens. The line runs behind the markers. -->
  <ol v-if="months.length" class="grid lg:auto-cols-fr lg:grid-flow-col">
    <li v-for="(step, i) in months" :key="step.month" class="relative flex gap-4 pb-6 lg:block lg:pr-5 lg:pb-0">
      <span class="absolute top-4 left-4 h-full w-0.5 bg-(--bar-soft) lg:h-0.5 lg:w-full" aria-hidden="true" />
      <span class="relative grid size-8.5 shrink-0 place-items-center rounded-full" :class="step.done ? 'bg-toska-600 text-white' : UPCOMING[i % UPCOMING.length]">
        <UIcon :name="step.done ? 'i-lucide-check' : 'i-lucide-flower-2'" class="size-4.5" />
      </span>
      <div class="min-w-0 lg:mt-3">
        <h3 class="font-semibold text-highlighted">{{ formatMonth(step.month) }}</h3>
        <p class="text-sm">{{ step.first }}</p>
        <p class="text-sm text-muted">{{ step.done ? "Selesai" : step.more ? `dan ${step.more} tugas lain` : "" }}</p>
      </div>
    </li>
    <li class="flex gap-4 lg:block">
      <span class="relative grid size-8.5 shrink-0 place-items-center rounded-full bg-kertas-600 text-white"><UIcon name="i-lucide-heart" class="size-4.5" /></span>
      <div class="lg:mt-3">
        <h3 class="font-semibold text-highlighted">Hari pernikahan</h3>
        <p class="text-sm">{{ formatDate(weddingDate) }}</p>
      </div>
    </li>
  </ol>
</template>
