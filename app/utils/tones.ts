/** Each page has its own color, used in its header, its menu icon, its tile, and in dark mode on everything on it. */
export type PageName = "tugas" | "budget" | "vendor" | "tamu" | "rundown" | "seserahan" | "pengaturan";

// "light" and "dark" fix the scheme inside the field, so buttons and text fit its color in both modes.
export const PAGE_TONES: Record<PageName, string> = {
  tugas: "light bg-kunyit-300 text-nila-950",
  budget: "light bg-mint-300 text-nila-950",
  vendor: "light bg-karang-300 text-nila-950",
  tamu: "light bg-lila-300 text-nila-950",
  rundown: "light bg-langit-300 text-nila-950",
  seserahan: "light bg-mawar-300 text-nila-950",
  pengaturan: "dark bg-nila-600 text-white",
};
