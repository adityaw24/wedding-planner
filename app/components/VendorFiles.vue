<script setup lang="ts">
import type { Vendor, VendorFile } from "~/types";
import { FILE_ACCEPT, fileProblem, formatFileSize } from "~~/shared/files";

const props = defineProps<{ vendor: Vendor; files: VendorFile[]; base: string; canEdit: boolean; refresh: () => Promise<void> }>();
const send = useApi();
const toast = useToast();
const input = useTemplateRef("input");
const progress = ref<string | null>(null);

async function upload() {
  const chosen = [...(input.value?.files ?? [])];
  if (input.value) input.value.value = "";
  for (const [i, file] of chosen.entries()) {
    const problem = fileProblem(file);
    if (problem) {
      toast.add({ title: file.name, description: problem, color: "error" });
      continue;
    }
    progress.value = chosen.length > 1 ? `Mengupload ${i + 1} dari ${chosen.length}` : "Mengupload";
    try {
      const { id, type, uploadUrl } = await send<{ id: string; type: string; uploadUrl: string }>("POST", props.base, { vendorId: props.vendor.id, name: file.name, size: file.size });
      // A failed transfer is reported by the check that follows.
      await fetch(uploadUrl, { method: "PUT", headers: { "content-type": type }, body: file }).catch(() => null);
      await send("POST", `${props.base}/${id}/complete`);
    } catch {
      // useApi already showed the message.
    }
  }
  progress.value = null;
  await props.refresh();
}

const removing = ref<VendorFile | null>(null);
async function remove() {
  try {
    await send("DELETE", `${props.base}/${removing.value!.id}`);
    removing.value = null;
    await props.refresh();
  } catch {
    // useApi already showed the message.
  }
}
</script>

<template>
  <div v-if="files.length || canEdit" class="mt-4 border-t border-default pt-3">
    <ul v-if="files.length" :aria-label="`File ${vendor.name}`" class="mb-2">
      <li v-for="file in files" :key="file.id" class="flex items-center gap-2">
        <ULink :to="`${base}/${file.id}`" external target="_blank" rel="noopener" class="flex min-h-9 min-w-0 flex-1 items-center gap-2 text-sm text-primary">
          <UIcon name="i-lucide-paperclip" class="shrink-0" />
          <span class="truncate">{{ file.name }}</span>
        </ULink>
        <span class="shrink-0 text-sm text-muted">{{ formatFileSize(file.size) }}</span>
        <UButton v-if="canEdit" icon="i-lucide-x" color="neutral" variant="ghost" :aria-label="`Hapus file ${file.name}`" @click="removing = file" />
      </li>
    </ul>
    <template v-if="canEdit">
      <input ref="input" type="file" multiple :accept="FILE_ACCEPT" class="hidden" :aria-label="`Pilih file untuk ${vendor.name}`" @change="upload">
      <UButton icon="i-lucide-upload" color="neutral" variant="outline" :loading="!!progress" @click="input?.click()">{{ progress ?? "Upload file" }}</UButton>
    </template>
    <UModal :open="!!removing" title="Hapus file?" :description="removing?.name" @update:open="(value: boolean) => { if (!value) removing = null }">
      <template #footer>
        <UButton color="neutral" variant="ghost" @click="removing = null">Batal</UButton>
        <UButton color="error" loading-auto @click="remove">Hapus</UButton>
      </template>
    </UModal>
  </div>
</template>
