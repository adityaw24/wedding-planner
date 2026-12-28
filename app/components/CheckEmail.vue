<script setup lang="ts">
const props = defineProps<{ email: string; next: string }>();
const failure = ref("");
const waiting = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(timer));

async function resend() {
  failure.value = "";
  const { error } = await useAuthClient().sendVerificationEmail({ email: props.email, callbackURL: props.next });
  if (error) {
    failure.value = authMessage(error);
    return;
  }
  waiting.value = true;
  timer = setTimeout(() => { waiting.value = false; }, 30_000);
}
</script>

<template>
  <div class="space-y-5">
    <span class="grid size-14 place-items-center rounded-full bg-primary/10 text-primary"><UIcon name="i-lucide-mail-check" class="size-6" /></span>
    <p>Buka link di email yang kami kirim ke <strong class="break-words text-highlighted">{{ email }}</strong> untuk mengaktifkan akun. Link berlaku 24 jam.</p>
    <p class="text-muted">Tidak ada? Cek folder spam, atau kirim ulang.</p>
    <UAlert v-if="failure" color="error" variant="subtle" :title="failure" />
    <UButton block size="lg" variant="outline" loading-auto :disabled="waiting" @click="resend">{{ waiting ? "Email sudah dikirim ulang" : "Kirim ulang email" }}</UButton>
  </div>
</template>
