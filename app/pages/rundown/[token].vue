<script setup lang="ts">
import type { RundownItem } from "~/types";

type Shared = { title: string; weddingDate: string; venue: string | null; items: RundownItem[] };
const { data } = await useFetch<Shared>(`/api/rundown/${encodeURIComponent(String(useRoute().params.token))}`);
useHead({ title: () => (data.value ? `Rundown ${data.value.title}` : "Link tidak berlaku") });
</script>

<template>
  <AuthShell v-if="!data" title="Link tidak berlaku" description="Link rundown ini sudah dimatikan atau diganti. Minta link baru ke pengantin." />
  <main v-else class="toned tone-rundown min-h-dvh bg-page">
    <div class="mx-auto w-full max-w-4xl space-y-6 p-4 max-sm:pt-14 sm:p-8">
      <WeddingHero :title="data.title" :date="data.weddingDate" :venue="data.venue" />
      <div class="flex items-center justify-between">
        <h1 class="font-display text-3xl text-highlighted">Rundown</h1>
        <UColorModeButton />
      </div>
      <RundownList v-if="data.items.length" :items="data.items" :date="data.weddingDate" />
      <p v-else class="text-muted">Rundown belum diisi.</p>
    </div>
  </main>
</template>
