<script setup lang="ts">
type Segment = { label: string; value: number; text: string; tone: "strong" | "soft" | "bad" | "rest" };
const props = defineProps<{ segments: Segment[] }>();
const visible = computed(() => props.segments.filter((s) => s.value > 0));
</script>

<template>
  <div>
    <div class="flex h-3 gap-0.5 overflow-hidden rounded" aria-hidden="true">
      <div v-if="!visible.length" class="flex-1 bg-(--bar-rest)" />
      <div
        v-for="segment in visible" :key="segment.label" class="min-w-1" :title="`${segment.label}: ${segment.text}`"
        :style="{ flexGrow: segment.value, flexBasis: 0, backgroundColor: `var(--bar-${segment.tone})` }"
      />
    </div>
    <dl class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
      <div v-for="segment in segments" :key="segment.label" class="flex items-baseline gap-2">
        <span class="size-2.5 rounded-xs" :style="{ backgroundColor: `var(--bar-${segment.tone})` }" aria-hidden="true" />
        <dt class="text-sm text-muted">{{ segment.label }}</dt>
        <dd class="font-semibold tabular-nums">{{ segment.text }}</dd>
      </div>
    </dl>
  </div>
</template>
