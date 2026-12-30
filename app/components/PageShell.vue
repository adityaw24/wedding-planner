<script setup lang="ts">
const props = defineProps<{ title: string; tone?: PageName; error?: unknown }>();
const navbar = computed(() => props.tone
  ? { root: `relative h-28 overflow-hidden max-sm:h-32 max-sm:pt-11 border-none lg:h-40 lg:px-8 ${PAGE_TONES[props.tone]}`, left: "relative", right: "relative", title: "font-display text-2xl leading-normal font-normal min-[360px]:text-3xl sm:text-4xl lg:text-6xl" }
  : { root: "h-18 border-none max-sm:h-27 max-sm:pt-11 lg:px-8", title: "font-display text-2xl leading-normal font-normal" });
</script>

<template>
  <UDashboardPanel :ui="{ root: `toned bg-page ${tone ? `tone-${tone}` : ''}`, body: '*:shrink-0 gap-5 pb-28 sm:gap-6 sm:pb-28 lg:px-8 lg:pb-10' }">
    <template #header>
      <UDashboardNavbar :title="title" :ui="navbar">
        <template #right>
          <img v-if="tone" :src="`/bunga-${tone}.svg`" alt="" width="500" height="200" class="pointer-events-none absolute right-full bottom-0 h-40 w-auto max-w-none translate-y-1/2 max-lg:hidden" :class="$slots.actions ? 'mr-6' : ''">
          <slot name="actions" />
        </template>
      </UDashboardNavbar>
    </template>
    <template #body>
      <DemoBar />
      <UAlert v-if="error" color="error" variant="subtle" title="Data gagal dimuat. Muat ulang halaman ini." />
      <slot v-else />
    </template>
  </UDashboardPanel>
</template>
