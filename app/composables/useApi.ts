type Method = "POST" | "PUT" | "PATCH" | "DELETE";

/** Sends a change to the API and shows the server's message when it fails. */
export function useApi() {
  const toast = useToast();
  return async function send<T = unknown>(method: Method, url: string, body?: object): Promise<T> {
    try {
      return (await $fetch<unknown>(url, { method, body: body as Record<string, unknown> })) as T;
    } catch (error) {
      const { statusCode, data } = error as { statusCode?: number; data?: { message?: string } };
      if (statusCode === 401) await navigateTo("/masuk");
      toast.add({ title: data?.message ?? "Gagal menyimpan. Cek koneksi lalu coba lagi.", color: "error" });
      throw error;
    }
  };
}
