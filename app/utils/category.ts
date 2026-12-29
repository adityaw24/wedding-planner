import type { Category } from "~~/shared/constants";

const CATEGORY_ICONS: Record<Category, string> = {
  "Venue": "i-lucide-map-pin",
  "Katering": "i-lucide-utensils",
  "Dekorasi": "i-lucide-flower-2",
  "Busana & rias": "i-lucide-shirt",
  "Foto & video": "i-lucide-camera",
  "Undangan & suvenir": "i-lucide-gift",
  "Hiburan": "i-lucide-music",
  "Administrasi": "i-lucide-file-text",
  "Seserahan": "i-lucide-shopping-basket",
  "Mas kawin / mahar": "i-lucide-hand-coins",
  "Cincin": "i-lucide-gem",
  "Transportasi": "i-lucide-car",
  "Lainnya": "i-lucide-sparkles",
};

const tint = {
  pink: "bg-mawar-100 text-mawar-800 dark:bg-mawar-300 dark:text-nila-950",
  yellow: "bg-kunyit-100 text-kunyit-800 dark:bg-kunyit-300 dark:text-nila-950",
  teal: "bg-mint-100 text-mint-800 dark:bg-mint-300 dark:text-nila-950",
  orange: "bg-karang-100 text-karang-800 dark:bg-karang-300 dark:text-nila-950",
  violet: "bg-lila-100 text-lila-800 dark:bg-lila-300 dark:text-nila-950",
};

/** Decoration only: the icon and the label carry the meaning. */
const CATEGORY_TINTS: Record<Category, string> = {
  "Venue": tint.teal,
  "Katering": tint.orange,
  "Dekorasi": tint.pink,
  "Busana & rias": tint.violet,
  "Foto & video": tint.yellow,
  "Undangan & suvenir": tint.pink,
  "Hiburan": tint.violet,
  "Administrasi": tint.teal,
  "Seserahan": tint.pink,
  "Mas kawin / mahar": tint.teal,
  "Cincin": tint.yellow,
  "Transportasi": tint.orange,
  "Lainnya": tint.pink,
};

const isBuiltIn = (category: string): category is Category => Object.hasOwn(CATEGORY_ICONS, category);

// Categories the couple made themselves share one icon and colour.
export const categoryIcon = (category: string) => isBuiltIn(category) ? CATEGORY_ICONS[category] : "i-lucide-tag";
export const categoryTint = (category: string) => isBuiltIn(category) ? CATEGORY_TINTS[category] : tint.violet;
