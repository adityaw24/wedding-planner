<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import type { BudgetItem, Gift, Payment, Vendor } from "~/types";
import { summarizeBudget, summarizeGifts } from "~~/shared/budget";
import { today } from "~~/shared/dates";
import { budgetItemSchema, paymentSchema } from "~~/shared/schemas";

const { id, wedding, canEdit } = useWedding();
const budget = useResource<BudgetItem>("budget");
const payments = useResource<Payment>("payments");
const vendors = useResource<Vendor>("vendors");
const gifts = useResource<Gift>("gifts");
const error = computed(() => budget.error.value ?? payments.error.value ?? vendors.error.value ?? gifts.error.value);
const now = today();

const money = computed(() => summarizeBudget(budget.items.value, payments.items.value, gifts.items.value));
// The gift list shows up as one read-only line. It is calculated, not stored, so it always matches that page.
const GIFTS_LINE = "gifts";
const giftList = computed(() => summarizeGifts(gifts.items.value));
const lines = computed<BudgetItem[]>(() => giftList.value.total
  ? [...budget.items.value, {
      id: GIFTS_LINE, name: "Daftar seserahan", category: "Seserahan", planned: giftList.value.total,
      actual: giftList.value.bought === giftList.value.count ? giftList.value.total : null, vendorId: null,
    }]
  : budget.items.value);
const giftsNote = computed(() => {
  const { bought, count, unpriced } = giftList.value;
  return `${bought} dari ${count} barang sudah dibeli${unpriced ? `, ${unpriced} belum ada harga` : ""}`;
});
/** Lines typed in by hand that may repeat what the gift list already counts. */
const possibleDoubles = computed(() => giftList.value.total ? budget.items.value.filter((i) => i.category === "Seserahan") : []);
const total = computed(() => wedding.value?.totalBudget ?? 0);
const bar = computed(() => [
  { label: "Dibayar", value: money.value.paid, text: formatRupiah(money.value.paid), tone: "strong" as const },
  { label: "Belum dibayar", value: money.value.unpaid, text: formatRupiah(money.value.unpaid), tone: "soft" as const },
  { label: "Sisa anggaran", value: total.value - money.value.committed, text: formatRupiah(Math.max(total.value - money.value.committed, 0)), tone: "rest" as const },
]);
const byCategory = computed(() => {
  const sums = Map.groupBy(lines.value, (i) => i.category);
  const rows = [...sums].map(([category, list]) => ({ category, amount: list.reduce((sum, i) => sum + (i.actual ?? i.planned), 0) }));
  const largest = Math.max(1, ...rows.map((r) => r.amount));
  return rows.sort((x, y) => y.amount - x.amount).map((r) => ({ ...r, width: `${(r.amount / largest) * 100}%` }));
});
const paidFor = (itemId: string) => itemId === GIFTS_LINE
  ? giftList.value.paid
  : payments.items.value.filter((p) => p.budgetItemId === itemId && p.paidOn).reduce((sum, p) => sum + p.amount, 0);
const vendorItems = computed(() => vendors.items.value.map((v) => ({ value: v.id, label: v.name })));
const itemOptions = computed(() => budget.items.value.map((i) => ({ value: i.id, label: i.name })));
const labelOf = (list: { value: string; label: string }[], value: string | null) => list.find((o) => o.value === value)?.label;

const itemColumns: TableColumn<BudgetItem>[] = [
  { accessorKey: "name", header: "Pos" },
  { accessorKey: "planned", header: "Rencana", meta: WIDE_ONLY },
  { accessorKey: "actual", header: "Aktual", meta: WIDE_ONLY },
  { id: "paid", header: "Dibayar", meta: WIDE_ONLY },
  { id: "actions" },
];
const paymentColumns: TableColumn<Payment>[] = [
  { accessorKey: "label", header: "Pembayaran" },
  { accessorKey: "amount", header: "Jumlah", meta: WIDE_ONLY },
  { accessorKey: "dueDate", header: "Jatuh tempo", meta: WIDE_ONLY },
  { accessorKey: "paidOn", header: "Lunas" },
  { id: "actions" },
];

const blankItem = () => ({
  name: "", category: undefined as string | undefined, planned: null as number | null, actual: null as number | null, vendorId: null as string | null,
});
const itemOpen = ref(false);
const itemId = ref<string | null>(null);
const item = reactive(blankItem());
function editItem(row?: BudgetItem) {
  itemId.value = row?.id ?? null;
  Object.assign(item, blankItem(), row && {
    name: row.name, category: row.category, planned: row.planned, actual: row.actual, vendorId: row.vendorId,
  });
  itemOpen.value = true;
}
async function removeItem(rowId: string) {
  await budget.remove(rowId);
  await payments.refresh();
}

const blankPayment = () => ({
  budgetItemId: undefined as string | undefined, label: "", amount: null as number | null, dueDate: null as string | null, paidOn: null as string | null,
});
const paymentOpen = ref(false);
const paymentId = ref<string | null>(null);
const payment = reactive(blankPayment());
function editPayment(row?: Payment) {
  paymentId.value = row?.id ?? null;
  Object.assign(payment, blankPayment(), row && {
    budgetItemId: row.budgetItemId, label: row.label, amount: row.amount, dueDate: row.dueDate, paidOn: row.paidOn,
  });
  paymentOpen.value = true;
}
const togglePaid = (row: Payment) => payments.save(row.id, { paidOn: row.paidOn ? null : now }).catch(() => {});
</script>

<template>
  <PageShell title="Budget" tone="budget" :error="error">
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <section class="sheet p-5 sm:p-6">
        <h2 class="text-muted">Perkiraan biaya</h2>
        <p class="mt-1 font-display text-3xl min-[360px]:text-4xl" :class="money.committed > total ? 'text-error' : 'text-highlighted'">{{ formatRupiah(money.committed) }}</p>
        <p class="mt-1 mb-6 text-muted">dari anggaran {{ formatRupiah(total) }}</p>
        <BarMeter :segments="bar" />
      </section>
      <section v-if="byCategory.length" class="sheet p-5 sm:p-6">
        <h2 class="font-display text-xl text-highlighted">Biaya per kategori</h2>
        <ul class="mt-4 space-y-3">
          <li v-for="row in byCategory" :key="row.category">
            <div class="flex justify-between gap-4 text-sm"><span>{{ row.category }}</span><span class="font-semibold tabular-nums">{{ formatRupiah(row.amount) }}</span></div>
            <div class="mt-1 h-2 rounded-r bg-(--bar-strong)" :style="{ width: row.width }" aria-hidden="true" />
          </li>
        </ul>
      </section>
    </div>
    <UAlert
      v-if="money.committed > total" color="error" variant="subtle"
      :title="`Perkiraan biaya melebihi anggaran ${formatRupiah(money.committed - total)}.`"
    />
    <UAlert
      v-if="possibleDoubles.length" color="warning" variant="subtle" title="Seserahan mungkin terhitung dua kali"
      :description="`Harga di menu Seserahan sekarang otomatis masuk Budget. Kalau pos ini isinya barang yang sama, hapus posnya: ${possibleDoubles.map((i) => i.name).join(', ')}.`"
    />
    <section class="sheet p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 class="font-display text-xl text-highlighted">Pos budget</h2>
        <UButton v-if="canEdit" icon="i-lucide-plus" @click="editItem()">Tambah pos</UButton>
      </div>
      <UTable class="mt-2" :ui="TABLE_UI" :data="lines" :columns="itemColumns" empty="Belum ada pos budget.">
        <template #name-cell="{ row }">
          <p class="font-medium text-highlighted">{{ row.original.name }}</p>
          <p v-if="row.original.id === GIFTS_LINE">{{ giftsNote }}</p>
          <p v-else>{{ [row.original.category, labelOf(vendorItems, row.original.vendorId)].filter(Boolean).join(", ") }}</p>
          <p class="mt-1 tabular-nums md:hidden">{{ row.original.actual == null ? "Rencana" : "Aktual" }} {{ formatRupiah(row.original.actual ?? row.original.planned) }}, dibayar {{ formatRupiah(paidFor(row.original.id)) }}</p>
        </template>
        <template #planned-cell="{ row }"><span class="tabular-nums">{{ formatRupiah(row.original.planned) }}</span></template>
        <template #actual-cell="{ row }">
          <span v-if="row.original.actual == null">Belum ada</span>
          <span v-else class="tabular-nums" :class="row.original.actual > row.original.planned && 'text-error'">{{ formatRupiah(row.original.actual) }}</span>
        </template>
        <template #paid-cell="{ row }"><span class="tabular-nums">{{ formatRupiah(paidFor(row.original.id)) }}</span></template>
        <template #actions-cell="{ row }">
          <div v-if="row.original.id === GIFTS_LINE" class="flex justify-end">
            <UButton :to="`/w/${id}/seserahan`" icon="i-lucide-arrow-right" color="neutral" variant="ghost" aria-label="Buka menu Seserahan" />
          </div>
          <RowActions
            v-else-if="canEdit" :name="row.original.name" warning="Semua pembayaran di pos ini ikut terhapus dan tidak bisa dikembalikan."
            :remove="() => removeItem(row.original.id)" @edit="editItem(row.original)"
          />
        </template>
      </UTable>
    </section>
    <section class="sheet p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 class="font-display text-xl text-highlighted">DP dan termin</h2>
        <UButton v-if="canEdit" icon="i-lucide-plus" variant="outline" :disabled="!budget.items.value.length" @click="editPayment()">Tambah pembayaran</UButton>
      </div>
      <UTable class="mt-2" :ui="TABLE_UI" :data="payments.items.value" :columns="paymentColumns" empty="Belum ada pembayaran. Tambah pos budget dulu, lalu catat DP atau termin.">
        <template #label-cell="{ row }">
          <p class="font-medium text-highlighted">{{ row.original.label }}</p>
          <p>{{ labelOf(itemOptions, row.original.budgetItemId) }}</p>
          <p class="mt-1 tabular-nums md:hidden">{{ formatRupiah(row.original.amount) }}<template v-if="row.original.dueDate">, tempo {{ formatDate(row.original.dueDate) }}</template></p>
        </template>
        <template #amount-cell="{ row }"><span class="tabular-nums">{{ formatRupiah(row.original.amount) }}</span></template>
        <template #dueDate-cell="{ row }">
          <span v-if="row.original.dueDate" :class="!row.original.paidOn && row.original.dueDate < now && 'text-error'">{{ formatDate(row.original.dueDate) }}</span>
        </template>
        <template #paidOn-cell="{ row }">
          <UCheckbox
            :model-value="!!row.original.paidOn" :disabled="!canEdit" :aria-label="`Lunas: ${row.original.label}`"
            :label="row.original.paidOn ? formatDate(row.original.paidOn) : 'Belum'" @update:model-value="togglePaid(row.original)"
          />
        </template>
        <template #actions-cell="{ row }">
          <RowActions v-if="canEdit" :name="row.original.label" :remove="() => payments.remove(row.original.id)" @edit="editPayment(row.original)" />
        </template>
      </UTable>
    </section>
    <FormModal v-model:open="itemOpen" :title="itemId ? 'Ubah pos' : 'Tambah pos'" :schema="budgetItemSchema" :state="item" :save="(v) => budget.save(itemId, v)">
      <UFormField label="Nama pos" name="name" required><UInput v-model="item.name" class="w-full" /></UFormField>
      <UFormField label="Kategori" name="category" required><CategorySelect v-model="item.category" /></UFormField>
      <UFormField label="Rencana" name="planned" required><MoneyInput v-model="item.planned" /></UFormField>
      <UFormField label="Aktual" name="actual" help="Harga yang disepakati. Kosongkan kalau belum tahu."><MoneyInput v-model="item.actual" /></UFormField>
      <UFormField label="Vendor" name="vendorId"><OptionalSelect v-model="item.vendorId" :items="vendorItems" empty-label="Tanpa vendor" /></UFormField>
    </FormModal>
    <FormModal v-model:open="paymentOpen" :title="paymentId ? 'Ubah pembayaran' : 'Tambah pembayaran'" :schema="paymentSchema" :state="payment" :save="(v) => payments.save(paymentId, v)">
      <UFormField label="Pos budget" name="budgetItemId" required><USelect v-model="payment.budgetItemId" :items="itemOptions" class="w-full" /></UFormField>
      <UFormField label="Keterangan" name="label" required><UInput v-model="payment.label" placeholder="DP 30%" class="w-full" /></UFormField>
      <UFormField label="Jumlah" name="amount" required><MoneyInput v-model="payment.amount" /></UFormField>
      <UFormField label="Jatuh tempo" name="dueDate"><DateInput v-model="payment.dueDate" clearable /></UFormField>
      <UFormField label="Tanggal bayar" name="paidOn" help="Kosongkan kalau belum dibayar."><DateInput v-model="payment.paidOn" clearable /></UFormField>
    </FormModal>
  </PageShell>
</template>
