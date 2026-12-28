export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  modules: ["@nuxt/ui", "@nuxt/eslint"],
  css: ["~/assets/css/main.css"],
  // Ship the icons used in the code with the page, so they do not pop in after a click.
  icon: { clientBundle: { scan: true } },
  devtools: { enabled: false },
  telemetry: false,
  app: {
    head: {
      htmlAttrs: { lang: "id" },
      title: "Wedding Planner",
      link: [
        { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      ],
      meta: [{ name: "robots", content: "noindex, nofollow" }],
    },
  },
  runtimeConfig: { public: { analytics: !!process.env.VERCEL } },
  typescript: { strict: true },
});
