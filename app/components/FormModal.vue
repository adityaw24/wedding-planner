<script setup lang="ts">
import type { z } from "zod";

const props = defineProps<{
  title: string;
  schema: z.ZodType;
  state: Record<string, unknown>;
  save: (values: object) => Promise<unknown>;
}>();
const open = defineModel<boolean>("open", { required: true });

async function submit(event: { data: unknown }) {
  try {
    await props.save(event.data as object);
    open.value = false;
  } catch {
    // useApi already showed the message. Keep the form open so nothing typed is lost.
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="title" description="Isi lalu simpan." :ui="{ description: 'sr-only' }">
    <template #body>
      <UForm :schema="schema" :state="state" class="space-y-4" @submit="submit">
        <slot />
        <div class="flex justify-end gap-2 pt-2">
          <UButton color="neutral" variant="ghost" @click="open = false">Batal</UButton>
          <UButton type="submit" loading-auto>Simpan</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
