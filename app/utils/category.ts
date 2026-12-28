import type { Category } from "~~/shared/constants";

export const CATEGORY_ICONS: Record<Category, string> = {
  "Venue": "i-lucide-map-pin",
  "Katering": "i-lucide-utensils",
  "Dekorasi": "i-lucide-flower-2",
  "Busana & rias": "i-lucide-shirt",
  "Foto & video": "i-lucide-camera",
  "Undangan & suvenir": "i-lucide-gift",
  "Hiburan": "i-lucide-music",
  "Administrasi": "i-lucide-file-text",
  "Seserahan & cincin": "i-lucide-gem",
  "Transportasi": "i-lucide-car",
  "Lainnya": "i-lucide-sparkles",
};

const tint = {
  pink: "bg-kertas-100 text-kertas-700 dark:bg-kertas-700 dark:text-kertas-100",
  yellow: "bg-kunyit-200 text-kunyit-900 dark:bg-kunyit-300 dark:text-kunyit-950",
  teal: "bg-toska-100 text-toska-700 dark:bg-toska-600 dark:text-toska-50",
  orange: "bg-jingga-200 text-jingga-800 dark:bg-jingga-400 dark:text-jingga-950",
  violet: "bg-anggrek-100 text-anggrek-700 dark:bg-anggrek-600 dark:text-anggrek-50",
};

/** Decoration only: the icon and the label carry the meaning. */
export const CATEGORY_TINTS: Record<Category, string> = {
  "Venue": tint.teal,
  "Katering": tint.orange,
  "Dekorasi": tint.pink,
  "Busana & rias": tint.violet,
  "Foto & video": tint.yellow,
  "Undangan & suvenir": tint.pink,
  "Hiburan": tint.violet,
  "Administrasi": tint.teal,
  "Seserahan & cincin": tint.yellow,
  "Transportasi": tint.orange,
  "Lainnya": tint.pink,
};
