<script setup lang="ts">
type Result = { linked: number; onlyPlanner: number; onlyInvitation: number; different: number; tooLarge: string[] };

const props = defineProps<{ weddingId: string }>();
const emit = defineEmits<{ synced: [] }>();
const base = `/api/weddings/${props.weddingId}/invitation`;
const { data: link } = useFetch<{ connected: boolean }>(base, { key: `invitation:${props.weddingId}` });
const send = useApi();
const toast = useToast();
const open = ref(false);
const result = ref<Result | null>(null);
const choices = reactive({ addToInvitation: true, addToPlanner: true, updateInvitation: false });
const nothing = { addToInvitation: false, addToPlanner: false, updateInvitation: false };
const pending = computed(() => (result.value ? result.value.onlyPlanner + result.value.onlyInvitation + result.value.different : 0));

/** Brings in RSVPs without adding or changing guests on either side. */
async function pull() {
  try {
    result.value = await send<Result>("POST", `${base}/sync`, nothing);
    emit("synced");
  } catch {
    // useApi already showed the message.
  }
}
async function sync() {
  try {
    result.value = await send<Result>("POST", `${base}/sync`, { ...choices });
    emit("synced");
    open.value = false;
    toast.add({ title: `Selesai. ${result.value.linked} tamu tersambung dengan undangan.`, color: "success" });
  } catch {
    // useApi already showed the message.
  }
}
onMounted(() => watch(link, (value) => { if (value?.connected) pull(); }, { immediate: true, once: true }));
</script>

<template>
  <template v-if="link?.connected">
    <UButton icon="i-lucide-refresh-cw" color="neutral" variant="outline" :loading="!result" @click="open = true">
      Sinkronkan undangan<template v-if="pending"> ({{ pending }})</template>
    </UButton>
    <UModal v-model:open="open" title="Sinkronkan undangan" description="RSVP dan check-in dari undangan sudah diperbarui.">
      <template v-if="result" #body>
        <div class="space-y-4">
          <p v-if="!pending">Daftar tamu di kedua aplikasi sudah sama.</p>
          <UCheckbox
            v-if="result.onlyPlanner" v-model="choices.addToInvitation" :label="`Tambahkan ${result.onlyPlanner} tamu ke undangan`"
            description="Baru ada di planner. Link personal mereka dibuat di undangan."
          />
          <UCheckbox
            v-if="result.onlyInvitation" v-model="choices.addToPlanner" :label="`Tambahkan ${result.onlyInvitation} tamu ke planner`"
            description="Baru ada di undangan."
          />
          <UCheckbox
            v-if="result.different" v-model="choices.updateInvitation" :label="`Perbarui data ${result.different} tamu di undangan`"
            description="Nama, jumlah, grup, atau nomornya berbeda. Undangan akan mengikuti planner."
          />
          <UAlert
            v-if="result.tooLarge.length" color="warning" variant="subtle"
            :title="`Tidak bisa dikirim karena lebih dari 20 orang: ${result.tooLarge.join(', ')}.`"
          />
        </div>
      </template>
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="open = false">Tutup</UButton>
        <UButton v-if="pending" loading-auto @click="sync">Sinkronkan</UButton>
      </template>
    </UModal>
  </template>
</template>
