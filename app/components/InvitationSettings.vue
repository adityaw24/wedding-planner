<script setup lang="ts">
import { connectInvitationSchema } from "~~/shared/invitation";

const props = defineProps<{ weddingId: string }>();
const base = `/api/weddings/${props.weddingId}/invitation`;
const send = useApi();
const toast = useToast();
const { data: link, refresh } = await useFetch<{ connected: boolean; url: string | null }>(base);
const wanted = ref(false);
const disconnecting = ref(false);
const state = reactive({ url: "", key: "" });

async function connect() {
  try {
    const { guests } = await send<{ guests: number }>("PUT", base, { ...state });
    state.key = "";
    await refresh();
    toast.add({ title: `Tersambung. Ada ${guests} tamu di undangan.`, color: "success" });
  } catch {
    // useApi already showed the message.
  }
}
async function disconnect() {
  try {
    await send("DELETE", base);
    disconnecting.value = false;
    wanted.value = false;
    await refresh();
  } catch {
    // useApi already showed the message.
  }
}
</script>

<template>
  <section class="sheet p-5 sm:p-6">
    <h2 class="font-display text-xl text-highlighted">Undangan digital</h2>
    <div v-if="link?.connected" class="mt-2">
      <p>Tersambung ke <ULink :to="link.url ?? ''" target="_blank" rel="noopener noreferrer" class="text-primary">{{ link.url }}</ULink>.</p>
      <p class="mt-1 text-muted">RSVP dan check-in masuk ke halaman Tamu setiap kali halaman itu dibuka.</p>
      <UButton class="mt-4" color="error" variant="outline" @click="disconnecting = true">Putuskan sambungan</UButton>
    </div>
    <div v-else>
      <USwitch
        v-model="wanted" class="mt-4" label="Sambungkan ke undangan digital"
        description="Opsional. Tanpa ini, tamu dan RSVP dicatat manual di sini."
      />
      <UForm v-if="wanted" :schema="connectInvitationSchema" :state="state" class="mt-4 space-y-4" @submit="connect">
        <UFormField label="Alamat undangan" name="url">
          <UInput v-model="state.url" type="url" placeholder="https://undangan.contoh.com" class="w-full" />
        </UFormField>
        <UFormField label="Kunci sambungan" name="key" help="Nilai PLANNER_API_KEY dari pengaturan server undangan.">
          <PasswordInput v-model="state.key" autocomplete="off" noun="kunci" />
        </UFormField>
        <UButton type="submit" loading-auto>Sambungkan</UButton>
      </UForm>
    </div>
    <UModal v-model:open="disconnecting" title="Putuskan sambungan?" description="Tamu dan RSVP yang sudah ada tetap tersimpan di kedua aplikasi.">
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="disconnecting = false">Batal</UButton>
        <UButton color="error" loading-auto @click="disconnect">Putuskan</UButton>
      </template>
    </UModal>
  </section>
</template>
