export default defineAppConfig({
  ui: {
    colors: { primary: "kertas", secondary: "kunyit", neutral: "kabut", error: "merah" },
    button: { slots: { base: "rounded-lg" } },
    modal: { slots: { title: "font-display text-xl font-normal" } },
  },
});
