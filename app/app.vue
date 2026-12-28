<script setup lang="ts">
import { id } from "@nuxt/ui/locale";
</script>

<template>
  <UApp :locale="id">
    <NuxtLoadingIndicator color="var(--ui-primary)" />
    <NuxtPage />
  </UApp>
</template>
