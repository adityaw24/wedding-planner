<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import type { Vendor } from "~/types";
import { CATEGORIES, type Category, VENDOR_STATUS_LABELS, type VendorStatus } from "~~/shared/constants";
import { vendorSchema } from "~~/shared/schemas";

const { canEdit } = useWedding();
const { items: vendors, error, save, remove } = useResource<Vendor>("vendors");
const status = ref<string | null>(null);
const visible = computed(() => vendors.value.filter((v) => !status.value || v.status === status.value));
const statusItems = toItems(VENDOR_STATUS_LABELS);
const statusColor = { considering: "neutral", contacted: "warning", booked: "success", rejected: "error" } as const;

const columns: TableColumn<Vendor>[] = [
  { accessorKey: "name", header: "Vendor" },
  { accessorKey: "status", header: "Status" },
  { accessorKey: "contactName", header: "Kontak" },
  { accessorKey: "price", header: "Harga" },
  { id: "actions" },
];

const blank = () => ({
  name: "", category: undefined as Category | undefined, status: "considering" as VendorStatus, contactName: null as string | null,
  phone: null as string | null, price: null as number | null, contractUrl: null as string | null, notes: null as string | null,
});
const open = ref(false);
const editing = ref<string | null>(null);
const state = reactive(blank());
function edit(vendor?: Vendor) {
  editing.value = vendor?.id ?? null;
  Object.assign(state, blank());
  if (vendor) {
    const { id: _id, ...values } = vendor;
    Object.assign(state, values);
  }
  open.value = true;
}
</script>

<template>
  <PageShell title="Vendor" :error="error">
    <template #actions>
      <UButton v-if="canEdit" icon="i-lucide-plus" @click="edit()">Tambah vendor</UButton>
    </template>
    <OptionalSelect v-model="status" :items="statusItems" empty-label="Semua status" class="sm:max-w-56" aria-label="Filter status" />
    <UTable :data="visible" :columns="columns" empty="Belum ada vendor di sini.">
      <template #name-cell="{ row }">
        <p class="font-medium text-highlighted">{{ row.original.name }}</p>
        <p>{{ row.original.category }}</p>
        <ULink v-if="row.original.contractUrl" :to="row.original.contractUrl" target="_blank" rel="noopener noreferrer" class="text-primary">Kontrak</ULink>
      </template>
      <template #status-cell="{ row }">
        <UBadge variant="subtle" :color="statusColor[row.original.status]">{{ VENDOR_STATUS_LABELS[row.original.status] }}</UBadge>
      </template>
      <template #contactName-cell="{ row }">
        <p>{{ row.original.contactName }}</p>
        <ULink v-if="row.original.phone" :to="whatsappUrl(row.original.phone)" target="_blank" rel="noopener noreferrer" class="text-primary">{{ row.original.phone }}</ULink>
      </template>
      <template #price-cell="{ row }">
        <span class="tabular-nums">{{ row.original.price == null ? "Belum ada" : formatRupiah(row.original.price) }}</span>
      </template>
      <template #actions-cell="{ row }">
        <RowActions v-if="canEdit" :name="row.original.name" :remove="() => remove(row.original.id)" @edit="edit(row.original)" />
      </template>
    </UTable>
    <FormModal v-model:open="open" :title="editing ? 'Ubah vendor' : 'Tambah vendor'" :schema="vendorSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Nama vendor" name="name" required><UInput v-model="state.name" class="w-full" /></UFormField>
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Kategori" name="category" required><USelect v-model="state.category" :items="[...CATEGORIES]" class="w-full" /></UFormField>
        <UFormField label="Status" name="status"><USelect v-model="state.status" :items="statusItems" class="w-full" /></UFormField>
        <UFormField label="Nama kontak" name="contactName"><UInput v-model.nullable="state.contactName" class="w-full" /></UFormField>
        <UFormField label="WhatsApp" name="phone"><UInput v-model.nullable="state.phone" type="tel" class="w-full" /></UFormField>
      </div>
      <UFormField label="Harga" name="price"><MoneyInput v-model="state.price" /></UFormField>
      <UFormField label="Link kontrak" name="contractUrl" help="Misalnya link file di Google Drive"><UInput v-model.nullable="state.contractUrl" type="url" class="w-full" /></UFormField>
      <UFormField label="Catatan" name="notes"><UTextarea v-model.nullable="state.notes" class="w-full" /></UFormField>
    </FormModal>
  </PageShell>
</template>
