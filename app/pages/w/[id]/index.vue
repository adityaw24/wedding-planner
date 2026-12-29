<script setup lang="ts">
import type { BudgetItem, Gift, Guest, Payment, RundownItem, Task, Vendor } from "~/types";
import { summarizeBudget } from "~~/shared/budget";
import { today } from "~~/shared/dates";

const { id, wedding } = useWedding();
const tasks = useResource<Task>("tasks");
const budget = useResource<BudgetItem>("budget");
const payments = useResource<Payment>("payments");
const guests = useResource<Guest>("guests");
const vendors = useResource<Vendor>("vendors");
const rundown = useResource<RundownItem>("rundown");
const gifts = useResource<Gift>("gifts");
const error = computed(() => [tasks, budget, payments, guests, vendors, rundown, gifts].map((r) => r.error.value).find(Boolean));

const now = today();
const money = computed(() => summarizeBudget(budget.items.value, payments.items.value, gifts.items.value));
const openTasks = computed(() => tasks.items.value.filter((t) => !t.done));
const duePayments = computed(() =>
  payments.items.value.filter((p) => !p.paidOn).sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")).slice(0, 5),
);
const left = computed(() => (wedding.value?.totalBudget ?? 0) - money.value.committed);
const tiles = computed(() => {
  const total = tasks.items.value.length;
  const done = total - openTasks.value.length;
  const coming = guests.items.value.reduce((sum, g) => sum + comingCount(g), 0);
  const invited = guests.items.value.reduce((sum, g) => sum + g.pax, 0);
  const active = vendors.items.value.filter((v) => v.status !== "rejected");
  const booked = active.filter((v) => v.status === "booked").length;
  const start = rundown.items.value.map((r) => r.startTime).sort()[0];
  const assigned = rundown.items.value.filter((r) => r.personInCharge).length;
  const ready = gifts.items.value.filter((g) => g.status !== "planned").length;
  return [
    { tone: "tugas" as const, icon: "i-lucide-list-checks", label: "Tugas selesai", value: `${done} dari ${total}`, sub: `${openTasks.value.length} tugas masih terbuka`, done, total },
    {
      tone: "budget" as const, icon: "i-lucide-wallet", label: left.value < 0 ? "Lewat anggaran" : "Sisa anggaran", value: formatRupiah(Math.abs(left.value)),
      sub: `${formatRupiah(money.value.paid)} dibayar, ${formatRupiah(money.value.unpaid)} belum`, done: money.value.paid, total: money.value.committed,
    },
    { tone: "vendor" as const, icon: "i-lucide-store", label: "Vendor deal", value: String(booked), sub: `dari ${active.length} vendor`, done: booked, total: active.length },
    { tone: "tamu" as const, icon: "i-lucide-users", label: "Tamu hadir", value: String(coming), sub: `dari ${invited} orang diundang`, done: coming, total: invited },
    {
      tone: "rundown" as const, icon: "i-lucide-clock", label: "Rundown", value: start ? start.slice(0, 5).replace(":", ".") : "Kosong",
      sub: start ? `mulai, ${rundown.items.value.length} acara` : "Susun acara hari H", done: assigned, total: rundown.items.value.length,
    },
    { tone: "seserahan" as const, icon: "i-lucide-gift", label: "Seserahan siap", value: String(ready), sub: `dari ${gifts.items.value.length} barang`, done: ready, total: gifts.items.value.length },
  ];
});
</script>

<template>
  <PageShell title="Ringkasan" :error="error">
    <!-- Countdown with the two main tiles beside it, then the other four in a row. -->
    <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-12">
      <WeddingHero v-if="wedding" class="col-span-full xl:col-span-8 xl:row-span-2" :title="wedding.title" :date="wedding.weddingDate" :venue="wedding.venue" />
      <StatTile
        v-for="(tile, i) in tiles" :key="tile.tone" v-bind="tile" :to="`/w/${id}/${tile.tone}`"
        :class="i < 2 ? 'max-sm:col-span-full xl:col-span-4' : 'xl:col-span-3'"
      />
    </div>
    <section v-if="wedding && openTasks.length" class="sheet p-5 sm:p-6">
      <div class="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 class="font-display text-2xl text-highlighted">Menuju hari H</h2>
        <ULink :to="`/w/${id}/tugas`" class="py-2 font-medium text-primary">Lihat semua tugas</ULink>
      </div>
      <MonthPath :tasks="tasks.items.value" :from="now" :wedding-date="wedding.weddingDate" />
    </section>
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section class="toned tone-tugas sheet p-5 sm:p-6">
        <h2 class="font-display text-xl text-highlighted">Tugas terdekat</h2>
        <p v-if="!openTasks.length" class="mt-3 text-muted">Tidak ada tugas terbuka.</p>
        <ul v-else class="mt-3 space-y-4">
          <li v-for="task in openTasks.slice(0, 5)" :key="task.id" class="flex items-center gap-3">
            <CategoryIcon :category="task.category" />
            <span class="min-w-0">
              <span class="block font-medium text-highlighted">{{ task.title }}</span>
              <span v-if="task.dueDate" class="text-sm" :class="task.dueDate < now ? 'text-error' : 'text-muted'">{{ task.dueDate < now ? "Terlambat, " : "" }}{{ formatDate(task.dueDate) }}</span>
            </span>
          </li>
        </ul>
      </section>
      <section class="toned tone-budget sheet p-5 sm:p-6">
        <h2 class="font-display text-xl text-highlighted">Pembayaran berikutnya</h2>
        <p v-if="!duePayments.length" class="mt-3 text-muted">Tidak ada pembayaran tertunda.</p>
        <ul v-else class="mt-3 space-y-4">
          <li v-for="payment in duePayments" :key="payment.id" class="flex items-center justify-between gap-4">
            <span class="min-w-0">
              <span class="block font-medium text-highlighted">{{ payment.label }}</span>
              <span v-if="payment.dueDate" class="text-sm" :class="payment.dueDate < now ? 'text-error' : 'text-muted'">{{ payment.dueDate < now ? "Terlambat, " : "" }}{{ formatDate(payment.dueDate) }}</span>
            </span>
            <span class="shrink-0 font-semibold tabular-nums">{{ formatRupiah(payment.amount) }}</span>
          </li>
        </ul>
      </section>
    </div>
  </PageShell>
</template>
