/** Each page has its own color, used in its header, its menu icon, and its tile. */
export type PageName = "tugas" | "budget" | "vendor" | "tamu" | "pengaturan";

// "light" and "dark" fix the scheme inside the field, so buttons and text fit its color in both modes.
export const PAGE_TONES: Record<PageName, string> = {
  tugas: "light bg-kunyit-300 text-kertas-950",
  budget: "dark bg-toska-600 text-white",
  vendor: "light bg-jingga-400 text-kertas-950",
  tamu: "dark bg-anggrek-600 text-white",
  pengaturan: "dark bg-kertas-600 text-white",
};
