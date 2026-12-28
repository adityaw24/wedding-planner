import { injectAnalytics } from "@vercel/analytics/nuxt/runtime";
import { publicUrl } from "~~/shared/analytics";

// Not the package's own Nuxt module: that one reports addresses as they are, including secret links.
export default defineNuxtPlugin(() => {
  // The script only exists on Vercel.
  if (!useRuntimeConfig().public.analytics) return;
  injectAnalytics({ beforeSend: (event) => ({ ...event, url: publicUrl(event.url) }) });
});
