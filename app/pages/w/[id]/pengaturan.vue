<script setup lang="ts">
import { ROLE_LABELS } from "~~/shared/constants";
import { isDemoUser } from "~~/shared/demo";
import { updateWeddingSchema, weddingSchema } from "~~/shared/schemas";

const { id, wedding, refresh, isOwner } = useWedding();
const me = useMe();
const send = useApi();
const toast = useToast();
const base = `/api/weddings/${id}`;

const state = reactive({
  title: wedding.value?.title ?? "",
  weddingDate: wedding.value?.weddingDate ?? "",
  venue: wedding.value?.venue ?? null,
  totalBudget: wedding.value?.totalBudget ?? null as number | null,
  shiftTasks: true,
});
const schema = updateWeddingSchema.extend(weddingSchema.shape);
const dateChanged = computed(() => state.weddingDate !== wedding.value?.weddingDate);

async function saveWedding() {
  try {
    await send("PATCH", base, { ...state });
    await refresh();
    toast.add({ title: "Tersimpan.", color: "success" });
  } catch {
    // useApi already showed the message.
  }
}

const reminders = ref(wedding.value?.reminders ?? true);
async function saveReminders(enabled: boolean) {
  try {
    await send("PATCH", `${base}/reminders`, { enabled });
    await refresh();
  } catch {
    reminders.value = !enabled;
  }
}

const inviteRole = ref<"editor" | "viewer">("editor");
const inviteLink = ref("");
async function createInvite() {
  try {
    const { path } = await send<{ path: string }>("POST", `${base}/invites`, { role: inviteRole.value });
    inviteLink.value = new URL(path, window.location.origin).href;
  } catch {
    // useApi already showed the message.
  }
}
async function copyInvite() {
  try {
    await navigator.clipboard.writeText(inviteLink.value);
    toast.add({ title: "Link disalin.", color: "success" });
  } catch {
    toast.add({ title: "Gagal menyalin. Pilih dan salin link secara manual.", color: "error" });
  }
}

const removing = ref<{ userId: string; name: string } | null>(null);
async function removeMember() {
  const target = removing.value;
  if (!target) return;
  try {
    await send("DELETE", `${base}/members/${target.userId}`);
    removing.value = null;
    if (target.userId === me.value?.id) await navigateTo("/");
    else await refresh();
  } catch {
    // useApi already showed the message.
  }
}

const deleting = ref(false);
const typedTitle = ref("");
async function deleteWedding() {
  try {
    await send("DELETE", base);
    await navigateTo("/");
  } catch {
    // useApi already showed the message.
  }
}
</script>

<template>
  <PageShell title="Pengaturan" tone="pengaturan">
    <div class="grid grid-cols-1 items-start gap-5" :class="{ 'xl:grid-cols-2': isOwner }">
      <div v-if="isOwner" class="space-y-5">
        <section class="sheet p-5 sm:p-6">
          <h2 class="font-display text-xl text-highlighted">Detail pernikahan</h2>
          <UForm :schema="schema" :state="state" class="mt-4 space-y-4" @submit="saveWedding">
            <WeddingFields :model-value="state" />
            <USwitch v-if="dateChanged" v-model="state.shiftTasks" label="Geser tenggat tugas" description="Tugas yang belum selesai ikut maju atau mundur sesuai tanggal baru." />
            <UButton type="submit" loading-auto>Simpan</UButton>
          </UForm>
        </section>

        <InvitationSettings :wedding-id="id" />
      </div>
      <div class="space-y-5">
        <section class="sheet p-5 sm:p-6">
          <h2 class="font-display text-xl text-highlighted">Anggota</h2>
          <ul class="mt-2 divide-y divide-default border-y border-default">
            <li v-for="member in wedding?.members" :key="member.userId" class="flex items-center justify-between gap-4 py-3">
              <span class="min-w-0">
                <span class="block truncate">{{ member.name }}</span>
                <span class="block truncate text-sm text-muted">{{ member.email }}, {{ ROLE_LABELS[member.role] }}</span>
              </span>
              <UButton
                v-if="member.role !== 'owner' && !isDemoUser(me) && (isOwner || member.userId === me?.id)" color="error" variant="ghost"
                @click="removing = member"
              >{{ member.userId === me?.id ? "Keluar" : "Keluarkan" }}</UButton>
            </li>
          </ul>
          <div v-if="isOwner" class="mt-6">
            <div class="flex flex-wrap gap-2">
              <USelect
                v-model="inviteRole" aria-label="Akses anggota baru" class="w-40"
                :items="[{ value: 'editor', label: ROLE_LABELS.editor }, { value: 'viewer', label: ROLE_LABELS.viewer }]"
              />
              <UButton variant="outline" loading-auto @click="createInvite">Buat link undangan</UButton>
            </div>
            <div v-if="inviteLink" class="mt-3">
              <div class="flex gap-2">
                <UInput :model-value="inviteLink" readonly aria-label="Link undangan" class="flex-1" />
                <UButton icon="i-lucide-copy" color="neutral" variant="outline" aria-label="Salin link" @click="copyInvite" />
              </div>
              <p class="mt-2 text-sm text-muted">Berlaku 7 hari untuk satu orang. Link ini hanya tampil sekali.</p>
            </div>
          </div>
        </section>

        <section v-if="!isDemoUser(me)" class="sheet p-5 sm:p-6">
          <h2 class="font-display text-xl text-highlighted">Pengingat</h2>
          <USwitch
            v-model="reminders" class="mt-4" label="Kirim pengingat ke email saya"
            description="Dikirim 7 hari dan 1 hari sebelum tenggat, di hari H tenggat, dan sehari setelah terlewat."
            @update:model-value="saveReminders"
          />
        </section>

        <section v-if="isOwner" class="sheet p-5 sm:p-6">
          <h2 class="font-display text-xl text-highlighted">Hapus pernikahan</h2>
          <p class="mt-2 text-muted">Semua tugas, budget, vendor, dan tamu ikut terhapus dan tidak bisa dikembalikan.</p>
          <UButton class="mt-4" color="error" variant="outline" @click="deleting = true">Hapus pernikahan</UButton>
        </section>
      </div>
    </div>

    <UModal
      :open="!!removing" :title="removing?.userId === me?.id ? 'Keluar dari pernikahan ini?' : `Keluarkan ${removing?.name}?`"
      description="Akses hilang sekarang juga. Tugas yang dipegang jadi tanpa penanggung jawab." @update:open="(value: boolean) => { if (!value) removing = null }"
    >
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="removing = null">Batal</UButton>
        <UButton color="error" loading-auto @click="removeMember">{{ removing?.userId === me?.id ? "Keluar" : "Keluarkan" }}</UButton>
      </template>
    </UModal>
    <UModal v-model:open="deleting" title="Hapus pernikahan?" :description="`Ketik &quot;${wedding?.title}&quot; untuk melanjutkan.`">
      <template #body><UInput v-model="typedTitle" aria-label="Nama pernikahan" class="w-full" /></template>
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="deleting = false">Batal</UButton>
        <UButton color="error" loading-auto :disabled="typedTitle.trim() !== wedding?.title" @click="deleteWedding">Hapus permanen</UButton>
      </template>
    </UModal>
  </PageShell>
</template>
