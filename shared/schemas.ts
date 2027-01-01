import { z } from "zod";
import { GIFT_RECIPIENTS, GIFT_STATUSES, GUEST_SIDES, MAX_CATEGORY_LENGTH, MAX_GROUP_LENGTH, MAX_IMPORT_ROWS, RSVP_STATUSES, VENDOR_STATUSES } from "./constants";

// Do not use .default() or .transform() on fields here: updates use .partial(),
// and a default would overwrite stored values that the request did not mention.
const required = (max: number) => z.string().trim().min(1, "Wajib diisi").max(max, `Maksimal ${max} karakter`);
const optional = (max: number) => z.string().trim().max(max, `Maksimal ${max} karakter`).nullable().optional();
const day = z.iso.date("Tanggal tidak valid");
const amount = z.number("Isi dengan angka").int("Tanpa desimal").min(0, "Tidak boleh minus").max(1_000_000_000_000, "Terlalu besar");
const category = z.string("Pilih kategori").trim().min(1, "Pilih kategori").max(MAX_CATEGORY_LENGTH, `Maksimal ${MAX_CATEGORY_LENGTH} karakter`);
// Rendered as a link, so only web addresses: javascript: URLs must not get through.
const webLink = z.url({ protocol: /^https?$/, error: "Isi dengan link http atau https" }).max(500).nullable().optional();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Isi jam, misalnya 08:00");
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
  contractUrl: webLink,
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
  groupName: optional(MAX_GROUP_LENGTH),
  side: z.enum(GUEST_SIDES),
  pax: z.number("Isi dengan angka").int().min(1, "Minimal 1").max(50, "Maksimal 50"),
  phone: optional(30),
  rsvp: z.enum(RSVP_STATUSES),
  notes: optional(500),
});

export const rundownSchema = z.object({
  startTime: time,
  endTime: time.nullable().optional(),
  title: required(200),
  personInCharge: optional(120),
  location: optional(120),
  notes: optional(1000),
});

export const giftSchema = z.object({
  name: required(120),
  recipient: z.enum(GIFT_RECIPIENTS),
  status: z.enum(GIFT_STATUSES),
  price: amount.nullable().optional(),
  url: webLink,
  notes: optional(1000),
});

export const templateSchema = z.object({ list: z.enum(["rundown", "gifts"]) });
export const importGuestsSchema = z.object({ guests: z.array(guestSchema).min(1).max(MAX_IMPORT_ROWS) });
export const reminderSchema = z.object({ enabled: z.boolean() });
export const vendorFileSchema = z.object({ vendorId: z.uuid(), name: required(200), size: z.number().int() });
export const inviteSchema = z.object({ role: z.enum(["editor", "viewer"]) });
