<script setup lang="ts">
import type { Vendor, VendorFile } from "~/types";
import { VENDOR_STATUS_LABELS, type VendorStatus } from "~~/shared/constants";
import { vendorSchema } from "~~/shared/schemas";

const { id, canEdit } = useWedding();
const { items: vendors, error, save, remove } = useResource<Vendor>("vendors");
const filesUrl = `/api/weddings/${id}/vendor-files`;
const { data: files, refresh: refreshFiles } = useFetch<VendorFile[]>(filesUrl, { key: `vendor-files:${id}`, default: () => [] });
const status = ref<string | null>(null);
const visible = computed(() => vendors.value.filter((v) => !status.value || v.status === status.value));
const statusItems = toItems(VENDOR_STATUS_LABELS);
const statusColor = { considering: "neutral", contacted: "warning", booked: "success", rejected: "error" } as const;

const blank = () => ({
  name: "", category: undefined as string | undefined, status: "considering" as VendorStatus, contactName: null as string | null,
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
  <PageShell title="Vendor" tone="vendor" :error="error">
    <template #actions>
      <UButton v-if="canEdit" size="lg" color="neutral" icon="i-lucide-plus" @click="edit()">Tambah vendor</UButton>
    </template>
    <OptionalSelect v-model="status" :items="statusItems" empty-label="Semua status" class="sm:max-w-56" aria-label="Filter status" />
    <div v-if="!visible.length" class="sheet">
      <EmptyState icon="i-lucide-store" title="Belum ada vendor di sini" text="Simpan kandidat venue, katering, dan lainnya untuk dibandingkan harganya." />
    </div>
    <ul v-else class="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      <li v-for="vendor in visible" :key="vendor.id" class="sheet flex flex-col p-5">
        <div class="flex flex-wrap items-start gap-3">
          <CategoryIcon :category="vendor.category" />
          <div class="min-w-28 flex-1">
            <h2 class="font-semibold text-highlighted">{{ vendor.name }}</h2>
            <p class="text-sm text-muted">{{ vendor.category }}</p>
          </div>
          <UBadge class="whitespace-nowrap" variant="subtle" :color="statusColor[vendor.status]">{{ VENDOR_STATUS_LABELS[vendor.status] }}</UBadge>
        </div>
        <p class="mt-5 font-display text-2xl" :class="vendor.price == null ? 'text-muted' : 'text-highlighted'">{{ vendor.price == null ? "Harga belum ada" : formatRupiah(vendor.price) }}</p>
        <p v-if="vendor.notes" class="mt-2 line-clamp-3 text-sm whitespace-pre-line text-muted">{{ vendor.notes }}</p>
        <VendorFiles :vendor="vendor" :files="files.filter((f) => f.vendorId === vendor.id)" :base="filesUrl" :can-edit="canEdit" :refresh="refreshFiles" />
        <div class="mt-auto flex flex-wrap items-center gap-2 pt-5">
          <UButton v-if="vendor.phone" :to="whatsappUrl(vendor.phone)" target="_blank" rel="noopener noreferrer" icon="i-lucide-message-circle" variant="soft">{{ vendor.contactName ?? "WhatsApp" }}</UButton>
          <span v-else-if="vendor.contactName" class="text-sm text-muted">{{ vendor.contactName }}</span>
          <UButton v-if="vendor.contractUrl" :to="vendor.contractUrl" target="_blank" rel="noopener noreferrer" icon="i-lucide-file-text" color="neutral" variant="soft">Kontrak</UButton>
          <RowActions v-if="canEdit" class="ms-auto" :name="vendor.name" warning="File yang diupload ikut terhapus. Data tidak bisa dikembalikan." :remove="() => remove(vendor.id)" @edit="edit(vendor)" />
        </div>
      </li>
    </ul>
    <FormModal v-model:open="open" :title="editing ? 'Ubah vendor' : 'Tambah vendor'" :schema="vendorSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Nama vendor" name="name" required><UInput v-model="state.name" class="w-full" /></UFormField>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Kategori" name="category" required><CategorySelect v-model="state.category" /></UFormField>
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
