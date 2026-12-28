<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import type { Guest } from "~/types";
import { GUEST_SIDE_LABELS, MAX_IMPORT_ROWS, RSVP_LABELS, type GuestSide, type RsvpStatus } from "~~/shared/constants";
import { csvToGuests, guestsToCsv, type GuestRow } from "~~/shared/csv";
import { guestSchema } from "~~/shared/schemas";

const { id, wedding, canEdit } = useWedding();
const { items: guests, error, refresh, save, remove } = useResource<Guest>("guests");
const send = useApi();
const toast = useToast();
const search = ref("");
const rsvp = ref<string | null>(null);
const rsvpItems = toItems(RSVP_LABELS);
const rsvpColor = { pending: "neutral", yes: "success", no: "error" } as const;

const visible = computed(() => {
  const term = search.value.trim().toLowerCase();
  return guests.value.filter(
    (g) => (!rsvp.value || g.rsvp === rsvp.value) && (!term || `${g.name} ${g.groupName ?? ""}`.toLowerCase().includes(term)),
  );
});
const totalPax = computed(() => guests.value.reduce((sum, g) => sum + g.pax, 0));
const columns: TableColumn<Guest>[] = [
  { accessorKey: "name", header: "Nama" },
  { accessorKey: "pax", header: "Orang", meta: WIDE_ONLY },
  { accessorKey: "side", header: "Pihak", meta: WIDE_ONLY },
  { accessorKey: "phone", header: "Telepon", meta: WIDE_ONLY },
  { accessorKey: "rsvp", header: "RSVP" },
  { id: "actions" },
];

const blank = () => ({
  name: "", groupName: null as string | null, side: "both" as GuestSide, pax: 1, phone: null as string | null,
  rsvp: "pending" as RsvpStatus, notes: null as string | null,
});
const open = ref(false);
const editing = ref<string | null>(null);
const state = reactive(blank());
function edit(guest?: Guest) {
  editing.value = guest?.id ?? null;
  Object.assign(state, blank());
  if (guest) {
    const { name, groupName, side, pax, phone, rsvp: answer, notes } = guest;
    Object.assign(state, { name, groupName, side, pax, phone, rsvp: answer, notes });
  }
  open.value = true;
}

const fileInput = useTemplateRef("fileInput");
const pending = ref<{ guests: GuestRow[]; errors: string[] } | null>(null);
async function readFile() {
  const file = fileInput.value?.files?.[0];
  if (!file) return;
  if (file.size > 2_000_000) toast.add({ title: "File terlalu besar. Maksimal 2 MB.", color: "error" });
  else pending.value = csvToGuests(await file.text());
  if (fileInput.value) fileInput.value.value = "";
}
async function importGuests() {
  try {
    const { imported } = await send<{ imported: number }>("POST", `/api/weddings/${id}/guests-import`, { guests: pending.value?.guests });
    pending.value = null;
    toast.add({ title: `${imported} tamu ditambahkan.`, color: "success" });
    await refresh();
  } catch {
    // useApi already showed the message.
  }
}
function exportGuests() {
  const url = URL.createObjectURL(new Blob([guestsToCsv(guests.value)], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `tamu-${wedding.value?.weddingDate}.csv` });
  link.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <PageShell title="Tamu" tone="tamu" :error="error">
    <template #actions>
      <UButton v-if="canEdit" size="lg" color="neutral" icon="i-lucide-plus" @click="edit()">Tambah tamu</UButton>
    </template>
    <section class="sheet p-5 sm:p-6">
      <h2 class="text-muted">Total undangan</h2>
      <p class="mt-1 mb-5 font-display text-4xl text-highlighted">{{ totalPax }} orang</p>
      <BarMeter :segments="rsvpSegments(guests)" />
    </section>
    <div class="flex flex-wrap items-center gap-3">
      <UInput v-model="search" icon="i-lucide-search" placeholder="Cari nama atau grup" aria-label="Cari tamu" class="w-full sm:w-64" />
      <div class="w-full sm:w-44"><OptionalSelect v-model="rsvp" :items="rsvpItems" empty-label="Semua RSVP" aria-label="Filter RSVP" /></div>
      <div class="flex flex-wrap gap-2 sm:ms-auto">
        <template v-if="canEdit">
          <InvitationSync :wedding-id="id" @synced="refresh" />
          <input ref="fileInput" type="file" accept=".csv,text/csv" class="hidden" aria-label="File CSV tamu" @change="readFile">
          <UButton icon="i-lucide-upload" color="neutral" variant="outline" @click="fileInput?.click()">Import CSV</UButton>
        </template>
        <UButton icon="i-lucide-download" color="neutral" variant="outline" :disabled="!guests.length" @click="exportGuests">Export CSV</UButton>
      </div>
    </div>
    <div v-if="!visible.length" class="sheet">
      <EmptyState icon="i-lucide-users" title="Belum ada tamu di sini" text="Tambah satu per satu, atau import daftar dari file CSV." />
    </div>
    <UTable v-else class="sheet px-1 sm:px-2" :ui="TABLE_UI" :data="visible" :columns="columns">
      <template #name-cell="{ row }">
        <p class="font-medium text-highlighted">{{ row.original.name }}</p>
        <p v-if="row.original.groupName">{{ row.original.groupName }}</p>
        <p class="md:hidden">{{ row.original.pax }} orang, {{ GUEST_SIDE_LABELS[row.original.side].toLowerCase() }}</p>
        <ULink v-if="row.original.phone" :to="whatsappUrl(row.original.phone)" target="_blank" rel="noopener noreferrer" class="inline-block py-2 text-primary md:hidden">{{ row.original.phone }}</ULink>
      </template>
      <template #side-cell="{ row }">{{ GUEST_SIDE_LABELS[row.original.side] }}</template>
      <template #phone-cell="{ row }">
        <ULink v-if="row.original.phone" :to="whatsappUrl(row.original.phone)" target="_blank" rel="noopener noreferrer" class="inline-block py-2 text-primary">{{ row.original.phone }}</ULink>
      </template>
      <template #rsvp-cell="{ row }">
        <UBadge class="whitespace-nowrap" variant="subtle" :color="rsvpColor[row.original.rsvp]">{{ RSVP_LABELS[row.original.rsvp] }}<template v-if="row.original.rsvp === 'yes' && row.original.rsvpCount"> ({{ row.original.rsvpCount }})</template></UBadge>
        <p v-if="row.original.checkedInCount" class="mt-1">Datang {{ row.original.checkedInCount }}</p>
      </template>
      <template #actions-cell="{ row }">
        <RowActions v-if="canEdit" :name="row.original.name" :remove="() => remove(row.original.id)" @edit="edit(row.original)" />
      </template>
    </UTable>

    <FormModal v-model:open="open" :title="editing ? 'Ubah tamu' : 'Tambah tamu'" :schema="guestSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Nama" name="name" required><UInput v-model="state.name" class="w-full" /></UFormField>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Grup" name="groupName"><UInput v-model.nullable="state.groupName" placeholder="Teman kantor" class="w-full" /></UFormField>
        <UFormField label="Jumlah orang" name="pax" required><UInputNumber v-model="state.pax" :min="1" :max="50" class="w-full" /></UFormField>
        <UFormField label="Pihak" name="side"><USelect v-model="state.side" :items="toItems(GUEST_SIDE_LABELS)" class="w-full" /></UFormField>
        <UFormField label="RSVP" name="rsvp"><USelect v-model="state.rsvp" :items="rsvpItems" class="w-full" /></UFormField>
      </div>
      <UFormField label="WhatsApp" name="phone"><UInput v-model.nullable="state.phone" type="tel" class="w-full" /></UFormField>
      <UFormField label="Catatan" name="notes"><UTextarea v-model.nullable="state.notes" class="w-full" /></UFormField>
    </FormModal>

    <UModal :open="!!pending" title="Import tamu" :description="`${pending?.guests.length ?? 0} tamu siap ditambahkan.`" @update:open="(value: boolean) => { if (!value) pending = null }">
      <template v-if="pending" #body>
        <UAlert v-if="pending.guests.length > MAX_IMPORT_ROWS" color="error" variant="subtle" :title="`Maksimal ${MAX_IMPORT_ROWS} tamu per file. Bagi jadi beberapa file.`" />
        <div v-if="pending.errors.length">
          <p class="font-medium">{{ pending.errors.length }} masalah, baris ini dilewati:</p>
          <ul class="mt-2 max-h-48 list-disc overflow-auto ps-5 text-sm">
            <li v-for="message in pending.errors" :key="message">{{ message }}</li>
          </ul>
        </div>
        <p v-else>Tamu yang sudah ada tidak dicek, jadi file yang sama akan menambah data ganda.</p>
      </template>
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="pending = null">Batal</UButton>
        <UButton loading-auto :disabled="!pending?.guests.length || pending.guests.length > MAX_IMPORT_ROWS" @click="importGuests">Tambahkan</UButton>
      </template>
    </UModal>
  </PageShell>
</template>
