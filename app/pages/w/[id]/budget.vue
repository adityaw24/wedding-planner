<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import type { BudgetItem, Payment, Vendor } from "~/types";
import { summarizeBudget } from "~~/shared/budget";
import { CATEGORIES, type Category } from "~~/shared/constants";
import { today } from "~~/shared/dates";
import { budgetItemSchema, paymentSchema } from "~~/shared/schemas";

const { wedding, canEdit } = useWedding();
const budget = useResource<BudgetItem>("budget");
const payments = useResource<Payment>("payments");
const vendors = useResource<Vendor>("vendors");
const error = computed(() => budget.error.value ?? payments.error.value ?? vendors.error.value);
const now = today();

const money = computed(() => summarizeBudget(budget.items.value, payments.items.value));
const total = computed(() => wedding.value?.totalBudget ?? 0);
const stats = computed(() => [
  { label: "Total anggaran", value: formatRupiah(total.value) },
  { label: "Perkiraan biaya", value: formatRupiah(money.value.committed), alert: money.value.committed > total.value },
  { label: "Sudah dibayar", value: formatRupiah(money.value.paid) },
  { label: "Belum dibayar", value: formatRupiah(money.value.unpaid) },
]);
const paidFor = (itemId: string) =>
  payments.items.value.filter((p) => p.budgetItemId === itemId && p.paidOn).reduce((sum, p) => sum + p.amount, 0);
const vendorItems = computed(() => vendors.items.value.map((v) => ({ value: v.id, label: v.name })));
const itemOptions = computed(() => budget.items.value.map((i) => ({ value: i.id, label: i.name })));
const labelOf = (list: { value: string; label: string }[], value: string | null) => list.find((o) => o.value === value)?.label;

const itemColumns: TableColumn<BudgetItem>[] = [
  { accessorKey: "name", header: "Pos" },
  { accessorKey: "planned", header: "Rencana" },
  { accessorKey: "actual", header: "Aktual" },
  { id: "paid", header: "Dibayar" },
  { id: "actions" },
];
const paymentColumns: TableColumn<Payment>[] = [
  { accessorKey: "label", header: "Pembayaran" },
  { accessorKey: "amount", header: "Jumlah" },
  { accessorKey: "dueDate", header: "Jatuh tempo" },
  { accessorKey: "paidOn", header: "Lunas" },
  { id: "actions" },
];

const blankItem = () => ({
  name: "", category: undefined as Category | undefined, planned: null as number | null, actual: null as number | null, vendorId: null as string | null,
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
  <PageShell title="Budget" :error="error">
    <StatLine :stats="stats" />
    <UAlert
      v-if="money.committed > total" color="error" variant="subtle"
      :title="`Perkiraan biaya melebihi anggaran ${formatRupiah(money.committed - total)}.`"
    />
    <section>
      <div class="flex items-center justify-between gap-4">
        <h2 class="font-semibold">Pos budget</h2>
        <UButton v-if="canEdit" icon="i-lucide-plus" @click="editItem()">Tambah pos</UButton>
      </div>
      <UTable class="mt-2" :data="budget.items.value" :columns="itemColumns" empty="Belum ada pos budget.">
        <template #name-cell="{ row }">
          <p class="font-medium text-highlighted">{{ row.original.name }}</p>
          <p>{{ [row.original.category, labelOf(vendorItems, row.original.vendorId)].filter(Boolean).join(", ") }}</p>
        </template>
        <template #planned-cell="{ row }"><span class="tabular-nums">{{ formatRupiah(row.original.planned) }}</span></template>
        <template #actual-cell="{ row }">
          <span v-if="row.original.actual == null">Belum ada</span>
          <span v-else class="tabular-nums" :class="row.original.actual > row.original.planned && 'text-error'">{{ formatRupiah(row.original.actual) }}</span>
        </template>
        <template #paid-cell="{ row }"><span class="tabular-nums">{{ formatRupiah(paidFor(row.original.id)) }}</span></template>
        <template #actions-cell="{ row }">
          <RowActions
            v-if="canEdit" :name="row.original.name" warning="Semua pembayaran di pos ini ikut terhapus dan tidak bisa dikembalikan."
            :remove="() => removeItem(row.original.id)" @edit="editItem(row.original)"
          />
        </template>
      </UTable>
    </section>
    <section>
      <div class="flex items-center justify-between gap-4">
        <h2 class="font-semibold">DP dan termin</h2>
        <UButton v-if="canEdit" icon="i-lucide-plus" variant="outline" :disabled="!budget.items.value.length" @click="editPayment()">Tambah pembayaran</UButton>
      </div>
      <UTable class="mt-2" :data="payments.items.value" :columns="paymentColumns" empty="Belum ada pembayaran. Tambah pos budget dulu, lalu catat DP atau termin.">
        <template #label-cell="{ row }">
          <p class="font-medium text-highlighted">{{ row.original.label }}</p>
          <p>{{ labelOf(itemOptions, row.original.budgetItemId) }}</p>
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
      <UFormField label="Kategori" name="category" required><USelect v-model="item.category" :items="[...CATEGORIES]" class="w-full" /></UFormField>
      <UFormField label="Rencana" name="planned" required><MoneyInput v-model="item.planned" /></UFormField>
      <UFormField label="Aktual" name="actual" help="Harga yang disepakati. Kosongkan kalau belum tahu."><MoneyInput v-model="item.actual" /></UFormField>
      <UFormField label="Vendor" name="vendorId"><OptionalSelect v-model="item.vendorId" :items="vendorItems" empty-label="Tanpa vendor" /></UFormField>
    </FormModal>
    <FormModal v-model:open="paymentOpen" :title="paymentId ? 'Ubah pembayaran' : 'Tambah pembayaran'" :schema="paymentSchema" :state="payment" :save="(v) => payments.save(paymentId, v)">
      <UFormField label="Pos budget" name="budgetItemId" required><USelect v-model="payment.budgetItemId" :items="itemOptions" class="w-full" /></UFormField>
      <UFormField label="Keterangan" name="label" required><UInput v-model="payment.label" placeholder="DP 30%" class="w-full" /></UFormField>
      <UFormField label="Jumlah" name="amount" required><MoneyInput v-model="payment.amount" /></UFormField>
      <UFormField label="Jatuh tempo" name="dueDate"><UInput v-model.nullable="payment.dueDate" type="date" class="w-full" /></UFormField>
      <UFormField label="Tanggal bayar" name="paidOn" help="Kosongkan kalau belum dibayar."><UInput v-model.nullable="payment.paidOn" type="date" class="w-full" /></UFormField>
    </FormModal>
  </PageShell>
</template>
