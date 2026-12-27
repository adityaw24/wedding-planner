<script setup lang="ts">
const props = defineProps<{ name: string; warning?: string; remove: () => Promise<unknown> }>();
defineEmits<{ edit: [] }>();
const confirming = ref(false);

async function confirm() {
  try {
    await props.remove();
    confirming.value = false;
  } catch {
    // useApi already showed the message.
  }
}
</script>

<template>
  <div class="flex justify-end">
    <UButton icon="i-lucide-pencil" color="neutral" variant="ghost" :aria-label="`Ubah ${name}`" @click="$emit('edit')" />
    <UButton icon="i-lucide-trash-2" color="neutral" variant="ghost" :aria-label="`Hapus ${name}`" @click="confirming = true" />
    <UModal v-model:open="confirming" :title="`Hapus ${name}?`" :description="warning ?? 'Data yang dihapus tidak bisa dikembalikan.'">
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="confirming = false">Batal</UButton>
        <UButton color="error" loading-auto @click="confirm">Hapus</UButton>
      </template>
    </UModal>
  </div>
</template>
