<script setup lang="ts">
import type { Gift } from "~/types";
import { GIFT_RECIPIENTS, GIFT_STATUS_LABELS, GUEST_SIDE_LABELS, type GiftRecipient, type GiftStatus } from "~~/shared/constants";
import { giftSchema } from "~~/shared/schemas";

const { id, canEdit } = useWedding();
const { items: gifts, error, refresh, save, remove } = useResource<Gift>("gifts");
const send = useApi();
const statusItems = toItems(GIFT_STATUS_LABELS);
const recipientItems = GIFT_RECIPIENTS.map((value) => ({ value, label: GUEST_SIDE_LABELS[value] }));

const groups = computed(() => recipientItems
  .map((r) => ({ ...r, gifts: gifts.value.filter((g) => g.recipient === r.value) }))
  .filter((g) => g.gifts.length));
const count = (status: GiftStatus) => gifts.value.filter((g) => g.status === status).length;
const progress = computed(() => [
  { label: "Sudah dikemas", value: count("packed"), text: String(count("packed")), tone: "strong" as const },
  { label: "Sudah dibeli", value: count("bought"), text: String(count("bought")), tone: "soft" as const },
  { label: "Belum dibeli", value: count("planned"), text: String(count("planned")), tone: "rest" as const },
]);
const total = computed(() => gifts.value.reduce((sum, g) => sum + (g.price ?? 0), 0));

const blank = () => ({
  name: "", recipient: "bride" as GiftRecipient, status: "planned" as GiftStatus, price: null as number | null, url: null as string | null, notes: null as string | null,
});
const open = ref(false);
const editing = ref<string | null>(null);
const state = reactive(blank());
function edit(gift?: Gift) {
  editing.value = gift?.id ?? null;
  Object.assign(state, blank());
  if (gift) {
    const { name, recipient, status, price, url, notes } = gift;
    Object.assign(state, { name, recipient, status, price, url, notes });
  }
  open.value = true;
}
const setStatus = (gift: Gift, status: GiftStatus) => save(gift.id, { status }).catch(() => {});
async function fill() {
  try {
    await send("POST", `/api/weddings/${id}/template`, { list: "gifts" });
    await refresh();
  } catch {
    // useApi already showed the message.
  }
}
</script>

<template>
  <PageShell title="Seserahan" tone="seserahan" :error="error">
    <template #actions>
      <UButton v-if="canEdit" size="lg" color="neutral" icon="i-lucide-plus" @click="edit()">Tambah</UButton>
    </template>
    <div v-if="!gifts.length" class="sheet">
      <EmptyState icon="i-lucide-gift" title="Mulai daftar seserahan" text="Catat isi hantaran untuk kedua mempelai, harganya, dan mana yang sudah dibeli.">
        <UButton v-if="canEdit" size="lg" loading-auto @click="fill">Isi dengan contoh</UButton>
      </EmptyState>
    </div>
    <template v-else>
      <section class="sheet p-5 sm:p-6">
        <h2 class="text-muted">Total harga</h2>
        <p class="mt-1 mb-5 font-display text-3xl text-highlighted min-[360px]:text-4xl">{{ formatRupiah(total) }}</p>
        <BarMeter :segments="progress" />
        <p class="mt-4 text-sm text-muted">Total ini otomatis masuk ke <ULink :to="`/w/${id}/budget`" class="font-medium text-primary underline">Budget</ULink>. Barang yang sudah dibeli dihitung sebagai sudah dibayar.</p>
      </section>
      <section v-for="group in groups" :key="group.value">
        <h2 class="mb-3 font-display text-2xl text-highlighted">Untuk {{ group.label.toLowerCase() }}</h2>
        <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          <li v-for="gift in group.gifts" :key="gift.id" class="sheet flex flex-col p-5">
            <h3 class="font-semibold text-highlighted" :class="{ 'text-muted': gift.status === 'packed' }">{{ gift.name }}</h3>
            <p class="text-sm text-muted">{{ gift.price == null ? "Harga belum ada" : formatRupiah(gift.price) }}</p>
            <p v-if="gift.notes" class="mt-2 text-sm whitespace-pre-line">{{ gift.notes }}</p>
            <div class="mt-auto flex flex-wrap items-center gap-2 pt-4">
              <USelect
                v-if="canEdit" :model-value="gift.status" :items="statusItems" class="w-40" :aria-label="`Status: ${gift.name}`"
                @update:model-value="(value: GiftStatus) => setStatus(gift, value)"
              />
              <UBadge v-else color="neutral" variant="subtle">{{ GIFT_STATUS_LABELS[gift.status] }}</UBadge>
              <UButton v-if="gift.url" :to="gift.url" target="_blank" rel="noopener noreferrer" icon="i-lucide-external-link" color="neutral" variant="soft">Lihat</UButton>
              <RowActions v-if="canEdit" class="ms-auto" :name="gift.name" :remove="() => remove(gift.id)" @edit="edit(gift)" />
            </div>
          </li>
        </ul>
      </section>
    </template>
    <FormModal v-model:open="open" :title="editing ? 'Ubah seserahan' : 'Tambah seserahan'" :schema="giftSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Nama barang" name="name" required><UInput v-model="state.name" class="w-full" /></UFormField>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Untuk" name="recipient"><USelect v-model="state.recipient" :items="recipientItems" class="w-full" /></UFormField>
        <UFormField label="Status" name="status"><USelect v-model="state.status" :items="statusItems" class="w-full" /></UFormField>
      </div>
      <UFormField label="Harga" name="price"><MoneyInput v-model="state.price" /></UFormField>
      <UFormField label="Link barang" name="url" help="Misalnya link toko online"><UInput v-model.nullable="state.url" type="url" class="w-full" /></UFormField>
      <UFormField label="Catatan" name="notes" help="Merek, ukuran, atau warna"><UTextarea v-model.nullable="state.notes" class="w-full" /></UFormField>
    </FormModal>
  </PageShell>
</template>
