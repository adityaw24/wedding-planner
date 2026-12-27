<script setup lang="ts">
import type { BudgetItem, Guest, Payment, Task } from "~/types";
import { summarizeBudget } from "~~/shared/budget";
import { daysBetween, today } from "~~/shared/dates";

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
const stats = computed(() => {
  const coming = guests.items.value.filter((g) => g.rsvp === "yes").reduce((sum, g) => sum + g.pax, 0);
  const invited = guests.items.value.reduce((sum, g) => sum + g.pax, 0);
  const total = wedding.value?.totalBudget ?? 0;
  return [
    { label: "Tugas selesai", value: `${tasks.items.value.length - openTasks.value.length} dari ${tasks.items.value.length}` },
    { label: "Sisa anggaran", value: formatRupiah(total - money.value.committed), alert: money.value.committed > total },
    { label: "Sudah dibayar", value: formatRupiah(money.value.paid) },
    { label: "Tamu hadir", value: `${coming} dari ${invited}` },
  ];
});
</script>

<template>
  <PageShell title="Ringkasan" :error="error">
    <div v-if="wedding">
      <p class="text-4xl sm:text-5xl font-semibold tracking-tight text-primary">
        {{ countdown(daysBetween(now, wedding.weddingDate)) }}
      </p>
      <p class="mt-2 text-muted">{{ formatDate(wedding.weddingDate) }}<template v-if="wedding.venue">, {{ wedding.venue }}</template></p>
    </div>
    <StatLine :stats="stats" />
    <div class="grid gap-10 lg:grid-cols-2">
      <section>
        <div class="flex items-center justify-between">
          <h2 class="font-semibold">Tugas terdekat</h2>
          <ULink :to="`/w/${id}/tugas`" class="text-sm text-primary">Semua tugas</ULink>
        </div>
        <p v-if="!openTasks.length" class="mt-4 text-muted">Tidak ada tugas terbuka.</p>
        <ul v-else class="mt-2 divide-y divide-default">
          <li v-for="task in openTasks.slice(0, 5)" :key="task.id" class="flex justify-between gap-4 py-3">
            <span>{{ task.title }}</span>
            <span v-if="task.dueDate" class="shrink-0 text-sm" :class="task.dueDate < now ? 'text-error' : 'text-muted'">{{ formatDate(task.dueDate) }}</span>
          </li>
        </ul>
      </section>
      <section>
        <div class="flex items-center justify-between">
          <h2 class="font-semibold">Pembayaran berikutnya</h2>
          <ULink :to="`/w/${id}/budget`" class="text-sm text-primary">Semua budget</ULink>
        </div>
        <p v-if="!duePayments.length" class="mt-4 text-muted">Tidak ada pembayaran tertunda.</p>
        <ul v-else class="mt-2 divide-y divide-default">
          <li v-for="payment in duePayments" :key="payment.id" class="flex justify-between gap-4 py-3">
            <span>{{ payment.label }}
              <span v-if="payment.dueDate" class="block text-sm" :class="payment.dueDate < now ? 'text-error' : 'text-muted'">{{ formatDate(payment.dueDate) }}</span>
            </span>
            <span class="shrink-0 tabular-nums">{{ formatRupiah(payment.amount) }}</span>
          </li>
        </ul>
      </section>
    </div>
  </PageShell>
</template>
