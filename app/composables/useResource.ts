export function useResource<T extends { id: string }>(name: "tasks" | "vendors" | "budget" | "payments" | "guests" | "rundown" | "gifts") {
  const id = String(useRoute().params.id);
  const base = `/api/weddings/${id}/${name}`;
  const send = useApi();
  const { data, refresh, status, error } = useFetch<T[]>(base, { key: `${name}:${id}`, default: () => [] });

  async function save(itemId: string | null, values: object) {
    await (itemId ? send("PATCH", `${base}/${itemId}`, values) : send("POST", base, values));
    await refresh();
  }
  async function remove(itemId: string) {
    await send("DELETE", `${base}/${itemId}`);
    await refresh();
  }
  return { items: data, refresh, status, error, save, remove };
}
