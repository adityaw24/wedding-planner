<script setup lang="ts">
import { parseDate } from "@internationalized/date";
import { today } from "~~/shared/dates";

/** A YYYY-MM-DD string, picked from a calendar. */
const model = defineModel<string | null>();
const props = defineProps<{ clearable?: boolean }>();
const { id, ariaAttrs, emitFormChange } = useFormField({});
const open = ref(false);
const value = computed(() => (model.value ? parseDate(model.value) : undefined));
const text = computed(() => (model.value ? formatLongDate(model.value) : "Pilih tanggal"));

function pick(date: string | null) {
  model.value = date;
  emitFormChange();
  open.value = false;
}
</script>

<template>
  <!-- On small screens the calendar may cover the field, but always stays on screen. -->
  <UPopover v-model:open="open" :content="{ align: 'start', collisionPadding: 8, prioritizePosition: true }">
    <UButton
      :id="id" color="neutral" variant="outline" trailing-icon="i-lucide-calendar-days" :aria-description="text" v-bind="ariaAttrs"
      class="w-full justify-between bg-default font-normal" :class="model ? 'text-highlighted' : 'text-dimmed'"
    >{{ text }}</UButton>
    <template #content>
      <UCalendar class="p-3" :model-value="value" prevent-deselect initial-focus @update:model-value="(date) => pick(date ? String(date) : null)" />
      <div class="flex justify-between border-t border-default p-2">
        <UButton variant="ghost" @click="pick(today())">Hari ini</UButton>
        <UButton v-if="props.clearable && model" color="neutral" variant="ghost" @click="pick(null)">Kosongkan</UButton>
      </div>
    </template>
  </UPopover>
</template>
