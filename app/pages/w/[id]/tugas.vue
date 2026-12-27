<script setup lang="ts">
import type { Task } from "~/types";
import { CATEGORIES, type Category } from "~~/shared/constants";
import { addDays, today } from "~~/shared/dates";
import { taskSchema } from "~~/shared/schemas";

const { wedding, canEdit } = useWedding();
const { items: tasks, error, save, remove } = useResource<Task>("tasks");
const me = useMe();
const now = today();
const onlyMine = ref(false);
const people = computed(() => (wedding.value?.members ?? []).map((m) => ({ value: m.userId, label: m.name })));
const nameOf = (userId: string) => people.value.find((p) => p.value === userId)?.label;

const groups = computed(() => {
  const visible = tasks.value.filter((t) => !onlyMine.value || t.assigneeId === me.value?.id);
  const open = visible.filter((t) => !t.done);
  const soon = addDays(now, 30);
  return [
    { title: "Terlambat", tasks: open.filter((t) => t.dueDate && t.dueDate < now) },
    { title: "30 hari ke depan", tasks: open.filter((t) => t.dueDate && t.dueDate >= now && t.dueDate <= soon) },
    { title: "Nanti", tasks: open.filter((t) => !t.dueDate || t.dueDate > soon) },
    { title: "Selesai", tasks: visible.filter((t) => t.done) },
  ].filter((g) => g.tasks.length);
});

const blank = () => ({
  title: "", category: undefined as Category | undefined, dueDate: null as string | null,
  assigneeId: null as string | null, notes: null as string | null,
});
const open = ref(false);
const editing = ref<string | null>(null);
const state = reactive(blank());
function edit(task?: Task) {
  editing.value = task?.id ?? null;
  Object.assign(state, blank(), task && {
    title: task.title, category: task.category, dueDate: task.dueDate, assigneeId: task.assigneeId, notes: task.notes,
  });
  open.value = true;
}
const toggle = (task: Task) => save(task.id, { done: !task.done }).catch(() => {});
</script>

<template>
  <PageShell title="Tugas" :error="error">
    <template #actions>
      <UButton v-if="canEdit" icon="i-lucide-plus" @click="edit()">Tambah tugas</UButton>
    </template>
    <USwitch v-model="onlyMine" label="Hanya tugas saya" />
    <p v-if="!groups.length" class="text-muted">Belum ada tugas di sini.</p>
    <section v-for="group in groups" :key="group.title">
      <h2 class="font-semibold" :class="group.title === 'Terlambat' && 'text-error'">{{ group.title }} ({{ group.tasks.length }})</h2>
      <ul class="mt-2 divide-y divide-default border-y border-default">
        <li v-for="task in group.tasks" :key="task.id" class="flex items-start gap-3 py-3">
          <UCheckbox class="mt-1" :model-value="task.done" :disabled="!canEdit" :aria-label="`Selesai: ${task.title}`" @update:model-value="toggle(task)" />
          <div class="min-w-0 flex-1">
            <p :class="task.done && 'text-muted line-through'">{{ task.title }}</p>
            <p class="text-sm text-muted">
              {{ [task.category, task.dueDate && formatDate(task.dueDate), task.assigneeId && nameOf(task.assigneeId)].filter(Boolean).join(", ") }}
            </p>
            <p v-if="task.notes" class="mt-1 whitespace-pre-line text-sm">{{ task.notes }}</p>
          </div>
          <RowActions v-if="canEdit" :name="task.title" :remove="() => remove(task.id)" @edit="edit(task)" />
        </li>
      </ul>
    </section>
    <FormModal v-model:open="open" :title="editing ? 'Ubah tugas' : 'Tambah tugas'" :schema="taskSchema" :state="state" :save="(v) => save(editing, v)">
      <UFormField label="Tugas" name="title" required><UInput v-model="state.title" class="w-full" /></UFormField>
      <UFormField label="Kategori" name="category" required><USelect v-model="state.category" :items="[...CATEGORIES]" class="w-full" /></UFormField>
      <UFormField label="Tenggat" name="dueDate"><UInput v-model.nullable="state.dueDate" type="date" class="w-full" /></UFormField>
      <UFormField label="Penanggung jawab" name="assigneeId"><OptionalSelect v-model="state.assigneeId" :items="people" empty-label="Belum ditentukan" /></UFormField>
      <UFormField label="Catatan" name="notes"><UTextarea v-model.nullable="state.notes" class="w-full" /></UFormField>
    </FormModal>
  </PageShell>
</template>
