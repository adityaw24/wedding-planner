<script setup lang="ts">
import type { RundownItem } from "~/types";
import { rundownSchema } from "~~/shared/schemas";

const { id, wedding, refresh: refreshWedding, canEdit } = useWedding();
const { items, error, refresh, save, remove } = useResource<RundownItem>("rundown");
const send = useApi();
const toast = useToast();
const base = `/api/weddings/${id}`;

const blank = () => ({
  startTime: "", endTime: null as string | null, title: "", personInCharge: null as string | null, location: null as string | null, notes: null as string | null,
});
const open = ref(false);
const editing = ref<string | null>(null);
const state = reactive(blank());
function edit(item?: RundownItem) {
  editing.value = item?.id ?? null;
  Object.assign(state, blank());
  if (item) {
    const { startTime, endTime, title, personInCharge, location, notes } = item;
    Object.assign(state, { startTime, endTime, title, personInCharge, location, notes });
  }
  open.value = true;
}

async function change(request: () => Promise<unknown>, after: () => Promise<unknown>) {
  try {
    await request();
  } catch {
    // useApi already showed the message.
    return;
  }
  await after();
}
const fill = () => change(() => send("POST", `${base}/template`, { list: "rundown" }), refresh);
const share = () => change(() => send("POST", `${base}/rundown-link`), refreshWedding);
const closing = ref(false);
const unshare = () => change(() => send("DELETE", `${base}/rundown-link`), async () => { closing.value = false; await refreshWedding(); });

const link = computed(() => (wedding.value?.rundownToken ? new URL(`/rundown/${wedding.value.rundownToken}`, useRequestURL().origin).href : ""));
const whatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(`Rundown ${wedding.value?.title}: ${link.value}`)}`);
async function copy() {
  try {
    await navigator.clipboard.writeText(link.value);
    toast.add({ title: "Link disalin.", color: "success" });
  } catch {
    toast.add({ title: "Gagal menyalin. Pilih dan salin link secara manual.", color: "error" });
  }
}
</script>

<template>
  <PageShell title="Rundown" tone="rundown" :error="error">
    <template #actions>
      <UButton v-if="canEdit" size="lg" color="neutral" icon="i-lucide-plus" @click="edit()">Tambah</UButton>
    </template>
    <div v-if="!items.length" class="sheet">
      <EmptyState icon="i-lucide-clock" title="Susun acara hari H" text="Catat jam, acara, dan siapa yang bertanggung jawab. Mulai dari contoh, lalu sesuaikan.">
        <UButton v-if="canEdit" size="lg" loading-auto @click="fill">Isi dengan contoh</UButton>
      </EmptyState>
    </div>
    <template v-else>
      <section v-if="canEdit || link" class="sheet p-5 sm:p-6">
        <h2 class="font-display text-xl text-highlighted">Bagikan ke keluarga dan vendor</h2>
        <template v-if="link">
          <p class="mt-1 text-muted">Siapa pun yang punya link ini bisa melihat rundown tanpa akun. Budget, tamu, dan data lain tidak terlihat.</p>
          <div class="mt-4 flex flex-wrap gap-2">
            <UInput :model-value="link" readonly aria-label="Link rundown" class="min-w-48 flex-1" />
            <UButton icon="i-lucide-copy" color="neutral" variant="outline" @click="copy">Salin</UButton>
            <UButton icon="i-lucide-message-circle" :to="whatsapp" target="_blank" rel="noopener noreferrer">WhatsApp</UButton>
            <UButton v-if="canEdit" color="error" variant="ghost" @click="closing = true">Matikan link</UButton>
          </div>
        </template>
        <template v-else>
          <p class="mt-1 text-muted">Buat link yang bisa dibuka dari HP tanpa akun. Hanya rundown yang terlihat.</p>
          <UButton class="mt-4" icon="i-lucide-share-2" variant="outline" loading-auto @click="share">Buat link</UButton>
        </template>
      </section>
      <RundownList v-if="wedding" :items="items" :date="wedding.weddingDate">
        <template v-if="canEdit" #actions="{ item }">
          <RowActions :name="item.title" :remove="() => remove(item.id)" @edit="edit(item)" />
        </template>
      </RundownList>
    </template>
    <FormModal v-model:open="open" :title="editing ? 'Ubah acara' : 'Tambah acara'" :schema="rundownSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Acara" name="title" required><UInput v-model="state.title" class="w-full" /></UFormField>
      <div class="grid grid-cols-2 gap-4">
        <UFormField label="Mulai" name="startTime" required><UInput v-model="state.startTime" type="time" class="w-full" /></UFormField>
        <UFormField label="Selesai" name="endTime"><UInput v-model.nullable="state.endTime" type="time" class="w-full" /></UFormField>
      </div>
      <UFormField label="Penanggung jawab" name="personInCharge"><UInput v-model.nullable="state.personInCharge" placeholder="Om Budi, MC, WO" class="w-full" /></UFormField>
      <UFormField label="Tempat" name="location"><UInput v-model.nullable="state.location" class="w-full" /></UFormField>
      <UFormField label="Catatan" name="notes" help="Ikut terlihat di link yang dibagikan."><UTextarea v-model.nullable="state.notes" class="w-full" /></UFormField>
    </FormModal>
    <UModal v-model:open="closing" title="Matikan link rundown?" description="Orang yang sudah menerima link tidak bisa membukanya lagi. Link baru nanti akan berbeda.">
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="closing = false">Batal</UButton>
        <UButton color="error" loading-auto @click="unshare">Matikan</UButton>
      </template>
    </UModal>
  </PageShell>
</template>
