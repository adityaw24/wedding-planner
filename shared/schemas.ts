import { z } from "zod";
import { CATEGORIES, GUEST_SIDES, MAX_IMPORT_ROWS, RSVP_STATUSES, VENDOR_STATUSES } from "./constants";

// Do not use .default() or .transform() on fields here: updates use .partial(),
// and a default would overwrite stored values that the request did not mention.
const required = (max: number) => z.string().trim().min(1, "Wajib diisi").max(max, `Maksimal ${max} karakter`);
const optional = (max: number) => z.string().trim().max(max, `Maksimal ${max} karakter`).nullable().optional();
const day = z.iso.date("Tanggal tidak valid");
const amount = z.number("Isi dengan angka").int("Tanpa desimal").min(0, "Tidak boleh minus").max(1_000_000_000_000, "Terlalu besar");
const category = z.enum(CATEGORIES, "Pilih kategori");
const reference = z.uuid().nullable().optional();

export const weddingSchema = z.object({
  title: required(120),
  weddingDate: day,
  venue: optional(200),
  totalBudget: amount,
});
export const createWeddingSchema = weddingSchema.extend({ useTemplate: z.boolean() });
export const updateWeddingSchema = weddingSchema.partial().extend({ shiftTasks: z.boolean().optional() });

export const taskSchema = z.object({
  title: required(200),
  category,
  dueDate: day.nullable().optional(),
  assigneeId: reference,
  done: z.boolean().optional(),
  notes: optional(2000),
});

export const vendorSchema = z.object({
  name: required(120),
  category,
  status: z.enum(VENDOR_STATUSES),
  contactName: optional(120),
  phone: optional(30),
  price: amount.nullable().optional(),
  // Rendered as a link, so only web addresses: javascript: URLs must not get through.
  contractUrl: z.url({ protocol: /^https?$/, error: "Isi dengan link http atau https" }).max(500).nullable().optional(),
  notes: optional(2000),
});

export const budgetItemSchema = z.object({
  name: required(120),
  category,
  planned: amount,
  actual: amount.nullable().optional(),
  vendorId: reference,
});

export const paymentSchema = z.object({
  budgetItemId: z.uuid("Pilih pos budget"),
  label: required(120),
  amount: amount.min(1, "Harus lebih dari 0"),
  dueDate: day.nullable().optional(),
  paidOn: day.nullable().optional(),
});

export const guestSchema = z.object({
  name: required(120),
  groupName: optional(80),
  side: z.enum(GUEST_SIDES),
  pax: z.number("Isi dengan angka").int().min(1, "Minimal 1").max(50, "Maksimal 50"),
  phone: optional(30),
  rsvp: z.enum(RSVP_STATUSES),
  notes: optional(500),
});

export const importGuestsSchema = z.object({ guests: z.array(guestSchema).min(1).max(MAX_IMPORT_ROWS) });
export const reminderSchema = z.object({ enabled: z.boolean() });
export const inviteSchema = z.object({ role: z.enum(["editor", "viewer"]) });
