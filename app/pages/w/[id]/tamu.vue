<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import type { Guest } from "~/types";
import { GUEST_SIDE_LABELS, MAX_GROUP_LENGTH, MAX_IMPORT_ROWS, RSVP_LABELS, type GuestSide, type RsvpStatus } from "~~/shared/constants";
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

const side = ref<string | null>(null);
const group = ref<string | null>(null);

// Imported lists often spell one group in different cases, so those count as the same group.
const NO_GROUP = "no-group";
const groupKey = (g: Guest) => g.groupName?.trim() ? `group:${g.groupName.trim().toLowerCase()}` : NO_GROUP;
const groupItems = computed(() => {
  const names = new Map<string, string>();
  for (const g of guests.value) if (!names.has(groupKey(g))) names.set(groupKey(g), g.groupName?.trim() || "Tanpa grup");
  return [...names].map(([value, label]) => ({ value, label }))
    .sort((a, b) => Number(a.value === NO_GROUP) - Number(b.value === NO_GROUP) || a.label.localeCompare(b.label, "id"));
});
const groupNames = computed(() => groupItems.value.filter((i) => i.value !== NO_GROUP).map((i) => i.label));
// The last guest of the chosen group may be moved or removed.
watch(groupItems, (items) => { if (!items.some((i) => i.value === group.value)) group.value = null; });

const visible = computed(() => {
  const term = search.value.trim().toLowerCase();
  return guests.value.filter(
    (g) => (!rsvp.value || g.rsvp === rsvp.value) && (!side.value || g.side === side.value) && (!group.value || groupKey(g) === group.value)
      && (!term || `${g.name} ${g.groupName ?? ""}`.toLowerCase().includes(term)),
  );
});
const visiblePax = computed(() => visible.value.reduce((sum, g) => sum + g.pax, 0));
const filtered = computed(() => !!(search.value.trim() || rsvp.value || side.value || group.value));
function clearFilters() {
  search.value = "";
  rsvp.value = side.value = group.value = null;
}

const PAGE_SIZES = [10, 25, 50].map((value) => ({ value, label: `${value} per halaman` }));
const pageSize = ref(10);
const page = ref(1);
const paged = computed(() => visible.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
watch([search, rsvp, side, group, pageSize], () => { page.value = 1; });
// Removing the only guest on the last page would leave an empty page.
watch(() => visible.value.length, (count) => { page.value = Math.max(1, Math.min(page.value, Math.ceil(count / pageSize.value))); });
const listTop = useTemplateRef("listTop");
async function goTo(next: number) {
  page.value = next;
  await nextTick();
  listTop.value?.scrollIntoView({ block: "start" });
}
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
    <div class="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
      <UInput v-model="search" icon="i-lucide-search" placeholder="Cari nama atau grup" aria-label="Cari tamu" class="col-span-2 sm:w-64" />
      <div class="min-w-0 sm:w-44"><OptionalSelect v-model="side" :items="toItems(GUEST_SIDE_LABELS)" empty-label="Semua pihak" aria-label="Filter pihak" /></div>
      <div class="min-w-0 sm:w-44"><OptionalSelect v-model="group" :items="groupItems" empty-label="Semua grup" aria-label="Filter grup" /></div>
      <div class="col-span-2 sm:w-44"><OptionalSelect v-model="rsvp" :items="rsvpItems" empty-label="Semua RSVP" aria-label="Filter RSVP" /></div>
    </div>
    <div ref="listTop" class="flex scroll-mt-4 flex-wrap items-center gap-x-3 gap-y-2">
      <p v-if="guests.length" aria-live="polite">{{ visible.length }} tamu, {{ visiblePax }} orang</p>
      <UButton v-if="filtered" color="neutral" variant="link" icon="i-lucide-x" @click="clearFilters">Hapus filter</UButton>
      <div class="flex flex-wrap gap-2 max-sm:w-full sm:ms-auto">
        <template v-if="canEdit">
          <InvitationSync :wedding-id="id" @synced="refresh" />
          <input ref="fileInput" type="file" accept=".csv,text/csv" class="hidden" aria-label="File CSV tamu" @change="readFile">
          <UButton icon="i-lucide-upload" color="neutral" variant="outline" @click="fileInput?.click()">Import CSV</UButton>
        </template>
        <UButton icon="i-lucide-download" color="neutral" variant="outline" :disabled="!guests.length" @click="exportGuests">Export CSV</UButton>
      </div>
    </div>
    <div v-if="!visible.length" class="sheet">
      <EmptyState v-if="filtered" icon="i-lucide-search-x" title="Tidak ada tamu yang cocok" text="Ubah atau hapus filter untuk melihat tamu lain." />
      <EmptyState v-else icon="i-lucide-users" title="Belum ada tamu di sini" text="Tambah satu per satu, atau import daftar dari file CSV." />
    </div>
    <UTable v-else class="sheet px-1 sm:px-2" :ui="TABLE_UI" :data="paged" :columns="columns">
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
        <UBadge class="min-[360px]:whitespace-nowrap" variant="subtle" :color="rsvpColor[row.original.rsvp]">{{ RSVP_LABELS[row.original.rsvp] }}<template v-if="row.original.rsvp === 'yes' && row.original.rsvpCount"> ({{ row.original.rsvpCount }})</template></UBadge>
        <p v-if="row.original.checkedInCount" class="mt-1">Datang {{ row.original.checkedInCount }}</p>
      </template>
      <template #actions-cell="{ row }">
        <RowActions v-if="canEdit" :name="row.original.name" :remove="() => remove(row.original.id)" @edit="edit(row.original)" />
      </template>
    </UTable>
    <div v-if="visible.length > PAGE_SIZES[0]!.value" class="flex flex-wrap items-center justify-between gap-3">
      <p>{{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, visible.length) }} dari {{ visible.length }} tamu</p>
      <USelect v-model="pageSize" :items="PAGE_SIZES" class="w-40 sm:me-auto" aria-label="Jumlah tamu per halaman" />
      <UPagination v-if="visible.length > pageSize" class="max-sm:mx-auto" :page="page" :total="visible.length" :items-per-page="pageSize" :sibling-count="1" aria-label="Halaman daftar tamu" @update:page="goTo" />
    </div>

    <FormModal v-model:open="open" :title="editing ? 'Ubah tamu' : 'Tambah tamu'" :schema="guestSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Nama" name="name" required><UInput v-model="state.name" class="w-full" /></UFormField>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Grup" name="groupName"><CreatableSelect v-model="state.groupName" :options="groupNames" noun="grup" :max-length="MAX_GROUP_LENGTH" empty-label="Tanpa grup" /></UFormField>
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
