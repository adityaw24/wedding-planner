<script setup lang="ts">
const model = defineModel<string>({ required: true });
const props = withDefaults(defineProps<{ autocomplete: string; noun?: string }>(), { noun: "password" });
const shown = ref(false);
</script>

<template>
  <UInput v-model="model" size="lg" :type="shown ? 'text' : 'password'" :autocomplete="autocomplete" autocapitalize="off" spellcheck="false" class="w-full" :ui="{ trailing: 'pe-1' }">
    <template #trailing>
      <UButton
        type="button" color="neutral" variant="ghost" size="sm" :icon="shown ? 'i-lucide-eye-off' : 'i-lucide-eye'"
        :aria-label="`${shown ? 'Sembunyikan' : 'Tampilkan'} ${props.noun}`" @click="shown = !shown"
      />
    </template>
  </UInput>
</template>
