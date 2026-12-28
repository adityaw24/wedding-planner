<script setup lang="ts">
import type { BudgetItem, Guest, Payment, Task } from "~/types";
import { summarizeBudget } from "~~/shared/budget";
import { today } from "~~/shared/dates";

const { id, wedding } = useWedding();
const tasks = useResource<Task>("tasks");
const budget = useResource<BudgetItem>("budget");
const payments = useResource<Payment>("payments");
const guests = useResource<Guest>("guests");
const error = computed(() => tasks.error.value ?? budget.error.value ?? payments.error.value ?? guests.error.value);

const now = today();
const money = computed(() => summarizeBudget(budget.items.value, payments.items.value));
const openTasks = computed(() => tasks.items.value.filter((t) => !t.done));
const duePayments = computed(() =>
  payments.items.value.filter((p) => !p.paidOn).sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")).slice(0, 5),
);
const budgetBar = computed(() => [
  { label: "Dibayar", value: money.value.paid, text: formatRupiah(money.value.paid), tone: "strong" as const },
  { label: "Belum dibayar", value: money.value.unpaid, text: formatRupiah(money.value.unpaid), tone: "soft" as const },
]);
const left = computed(() => (wedding.value?.totalBudget ?? 0) - money.value.committed);
const doneCount = computed(() => tasks.items.value.length - openTasks.value.length);
const taskBar = computed(() => [
  { label: "Selesai", value: doneCount.value, text: String(doneCount.value), tone: "strong" as const },
  { label: "Terbuka", value: openTasks.value.length, text: String(openTasks.value.length), tone: "rest" as const },
]);
const coming = computed(() => guests.items.value.reduce((sum, g) => sum + comingCount(g), 0));
</script>

<template>
  <PageShell title="Ringkasan" :error="error">
    <WeddingHero v-if="wedding" :title="wedding.title" :date="wedding.weddingDate" :venue="wedding.venue" />
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <NuxtLink :to="`/w/${id}/tugas`" class="sheet block p-5 sm:p-6">
        <div class="flex items-center justify-between gap-4">
          <h2 class="text-muted">Tugas selesai</h2>
          <span class="grid size-10 place-items-center rounded-xl" :class="PAGE_TONES.tugas"><UIcon name="i-lucide-list-checks" class="size-5" /></span>
        </div>
        <p class="mt-1 mb-5 font-display text-3xl text-highlighted">{{ doneCount }} dari {{ tasks.items.value.length }}</p>
        <BarMeter :segments="taskBar" />
      </NuxtLink>
      <NuxtLink :to="`/w/${id}/budget`" class="sheet block p-5 sm:p-6">
        <div class="flex items-center justify-between gap-4">
          <h2 class="text-muted">{{ left < 0 ? "Lewat anggaran" : "Sisa anggaran" }}</h2>
          <span class="grid size-10 place-items-center rounded-xl" :class="PAGE_TONES.budget"><UIcon name="i-lucide-wallet" class="size-5" /></span>
        </div>
        <p class="mt-1 mb-5 font-display text-3xl" :class="left < 0 ? 'text-error' : 'text-highlighted'">{{ formatRupiah(Math.abs(left)) }}</p>
        <BarMeter :segments="budgetBar" />
      </NuxtLink>
      <NuxtLink :to="`/w/${id}/tamu`" class="sheet block p-5 sm:p-6">
        <div class="flex items-center justify-between gap-4">
          <h2 class="text-muted">Tamu hadir</h2>
          <span class="grid size-10 place-items-center rounded-xl" :class="PAGE_TONES.tamu"><UIcon name="i-lucide-users" class="size-5" /></span>
        </div>
        <p class="mt-1 mb-5 font-display text-3xl text-highlighted">{{ coming }} orang</p>
        <BarMeter :segments="rsvpSegments(guests.items.value)" />
      </NuxtLink>
    </div>
    <section v-if="wedding && openTasks.length" class="sheet p-5 sm:p-6">
      <div class="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 class="font-display text-2xl text-highlighted">Menuju hari H</h2>
        <ULink :to="`/w/${id}/tugas`" class="py-2 font-medium text-primary">Lihat semua tugas</ULink>
      </div>
      <MonthPath :tasks="tasks.items.value" :from="now" :wedding-date="wedding.weddingDate" />
    </section>
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section class="sheet p-5 sm:p-6">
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
      <section class="sheet p-5 sm:p-6">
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
