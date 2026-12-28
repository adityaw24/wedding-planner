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

const LEAF = "bg-pandan-100 text-pandan-700 dark:bg-pandan-700 dark:text-pandan-100";
const PALM = "bg-janur-200 text-janur-800 dark:bg-janur-700 dark:text-janur-100";
const BLOOM = "bg-sepatu-100 text-sepatu-700 dark:bg-sepatu-800 dark:text-sepatu-100";

/** Decoration only: the icon and the label carry the meaning. */
export const CATEGORY_TINTS: Record<Category, string> = {
  "Venue": LEAF,
  "Katering": PALM,
  "Dekorasi": BLOOM,
  "Busana & rias": BLOOM,
  "Foto & video": LEAF,
  "Undangan & suvenir": PALM,
  "Hiburan": PALM,
  "Administrasi": LEAF,
  "Seserahan & cincin": BLOOM,
  "Transportasi": LEAF,
  "Lainnya": PALM,
};
