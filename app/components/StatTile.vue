<script setup lang="ts">
const props = defineProps<{ tone: PageName; icon: string; to: string; label: string; value: string; sub: string; done: number; total: number }>();
const share = computed(() => (props.total > 0 ? Math.min(Math.max(props.done / props.total, 0), 1) : 0));
const AROUND = 2 * Math.PI * 21;
</script>

<template>
  <NuxtLink
    :to="to" :class="PAGE_TONES[tone]"
    class="@container flex h-full min-w-0 flex-col justify-between gap-4 rounded-3xl p-4 outline-offset-4 outline-primary transition-[filter] hover:brightness-95 focus-visible:outline-2 sm:p-5"
  >
    <span class="flex items-start justify-between gap-2">
      <span class="min-w-0 pt-1 font-semibold">{{ label }}</span>
      <!-- The ring fills up as the work gets done; the text below says the same. -->
      <span class="relative grid size-12 shrink-0 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 48 48" class="absolute inset-0 -rotate-90" fill="none" stroke="currentColor" stroke-width="5">
          <circle cx="24" cy="24" r="21" class="opacity-20" />
          <circle v-if="share" cx="24" cy="24" r="21" :stroke-dasharray="`${share * AROUND} ${AROUND}`" />
        </svg>
        <UIcon :name="icon" class="size-5" />
      </span>
    </span>
    <span class="block">
      <span class="block font-display text-2xl leading-tight wrap-break-word @min-[15rem]:text-3xl @min-[20rem]:text-4xl">{{ value }}</span>
      <span class="mt-1 block text-sm">{{ sub }}</span>
    </span>
  </NuxtLink>
</template>
