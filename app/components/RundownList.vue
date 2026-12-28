<script setup lang="ts">
import type { RundownItem } from "~/types";
import { currentSlot } from "~~/shared/rundown";

const props = defineProps<{ items: RundownItem[]; date: string }>();
defineSlots<{ actions?: (props: { item: RundownItem }) => unknown }>();

// The clock of the phone at the venue, so it is right in every Indonesian time zone. Unknown on the server.
const clock = ref<{ date: string; time: string }>();
function tick() {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  clock.value = { date: `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`, time: `${two(now.getHours())}:${two(now.getMinutes())}` };
}
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => { tick(); timer = setInterval(tick, 30_000); });
onUnmounted(() => clearInterval(timer));
const current = computed(() => (clock.value?.date === props.date ? currentSlot(props.items, clock.value.time) : -1));

const time = (value: string) => value.replace(":", ".");
</script>

<template>
  <ol class="sheet px-5 py-2 sm:px-6">
    <li v-for="(item, i) in items" :key="item.id" class="flex gap-4 sm:gap-6" :aria-current="i === current ? 'time' : undefined">
      <p class="w-14 shrink-0 py-4 text-right sm:w-20">
        <span class="block font-display text-xl leading-7 text-highlighted tabular-nums sm:text-2xl">{{ time(item.startTime) }}</span>
        <span v-if="item.endTime" class="block text-sm text-muted tabular-nums">{{ time(item.endTime) }}</span>
      </p>
      <div class="relative w-3 shrink-0" aria-hidden="true">
        <span class="absolute left-1/2 w-0.5 -translate-x-1/2 bg-(--bar-soft)" :class="[i ? 'top-0' : 'top-7', i === items.length - 1 ? 'h-7' : 'bottom-0']" />
        <span class="absolute top-6 left-0 size-3 rounded-full" :class="i === current ? 'bg-primary ring-4 ring-primary/30' : 'bg-(--bar-strong)'" />
      </div>
      <div class="flex min-w-0 flex-1 flex-wrap items-start justify-end gap-x-2 py-4">
        <div class="min-w-32 flex-1">
          <p v-if="i === current" class="text-sm font-semibold text-primary">Sedang berlangsung</p>
          <h3 class="leading-7 font-semibold text-highlighted">{{ item.title }}</h3>
          <p v-if="item.location || item.personInCharge" class="flex flex-wrap gap-x-4 text-sm text-muted">
            <span v-if="item.personInCharge" class="flex items-center gap-1.5"><UIcon name="i-lucide-user" class="size-4 shrink-0" />{{ item.personInCharge }}</span>
            <span v-if="item.location" class="flex items-center gap-1.5"><UIcon name="i-lucide-map-pin" class="size-4 shrink-0" />{{ item.location }}</span>
          </p>
          <p v-if="item.notes" class="mt-1 text-sm whitespace-pre-line">{{ item.notes }}</p>
        </div>
        <slot name="actions" :item="item" />
      </div>
    </li>
  </ol>
</template>
