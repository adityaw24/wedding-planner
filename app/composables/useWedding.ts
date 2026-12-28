import type { Role } from "~~/shared/constants";

export type WeddingDetail = {
  id: string; title: string; weddingDate: string; venue: string | null; totalBudget: number; role: Role; reminders: boolean; rundownToken: string | null;
  members: { userId: string; name: string; email: string; role: Role }[];
};

export function useWedding() {
  const id = String(useRoute().params.id);
  const request = useFetch<WeddingDetail>(`/api/weddings/${id}`, { key: `wedding:${id}` });
  const canEdit = computed(() => !!request.data.value && request.data.value.role !== "viewer");
  const isOwner = computed(() => request.data.value?.role === "owner");
  return { id, request, wedding: request.data, refresh: request.refresh, canEdit, isOwner };
}
