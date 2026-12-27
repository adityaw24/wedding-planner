export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  modules: ["@nuxt/ui", "@nuxt/eslint"],
  css: ["~/assets/css/main.css"],
  devtools: { enabled: false },
  telemetry: false,
  app: {
    head: {
      htmlAttrs: { lang: "id" },
      title: "Wedding Planner",
      meta: [{ name: "robots", content: "noindex, nofollow" }],
    },
  },
  typescript: { strict: true },
});
