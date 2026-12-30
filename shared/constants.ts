export const ROLES = ["owner", "editor", "viewer"] as const;
export const VENDOR_STATUSES = ["considering", "contacted", "booked", "rejected"] as const;
export const GUEST_SIDES = ["bride", "groom", "both"] as const;
export const GIFT_RECIPIENTS = ["bride", "groom"] as const;
export const GIFT_STATUSES = ["planned", "bought", "packed"] as const;
export const RSVP_STATUSES = ["pending", "yes", "no"] as const;

export type Role = (typeof ROLES)[number];
export type VendorStatus = (typeof VENDOR_STATUSES)[number];
export type GuestSide = (typeof GUEST_SIDES)[number];
export type GiftRecipient = (typeof GIFT_RECIPIENTS)[number];
export type GiftStatus = (typeof GIFT_STATUSES)[number];
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const ROLE_LABELS: Record<Role, string> = { owner: "Pemilik", editor: "Editor", viewer: "Hanya lihat" };
export const VENDOR_STATUS_LABELS: Record<VendorStatus, string> = {
  considering: "Dipertimbangkan",
  contacted: "Sudah dihubungi",
  booked: "Deal",
  rejected: "Tidak jadi",
};
export const GUEST_SIDE_LABELS: Record<GuestSide, string> = {
  bride: "Mempelai wanita",
  groom: "Mempelai pria",
  both: "Keduanya",
};
export const GIFT_STATUS_LABELS: Record<GiftStatus, string> = { planned: "Belum dibeli", bought: "Sudah dibeli", packed: "Sudah dikemas" };
export const RSVP_LABELS: Record<RsvpStatus, string> = { pending: "Belum jawab", yes: "Hadir", no: "Tidak hadir" };

/** Offered for tasks, vendors and budget items. Couples can also type their own. */
export const CATEGORIES = [
  "Venue", "Katering", "Dekorasi", "Busana & rias", "Foto & video", "Undangan & suvenir",
  "Hiburan", "Administrasi", "Seserahan", "Mas kawin / mahar", "Cincin",
  "Transportasi", "Lainnya",
] as const;

export const MAX_CATEGORY_LENGTH = 40;
export const MAX_GROUP_LENGTH = 80;

export type Category = (typeof CATEGORIES)[number];

export const MAX_IMPORT_ROWS = 1000;
