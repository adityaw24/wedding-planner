import { relations, sql } from "drizzle-orm";
import {
  bigint, boolean, check, date, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { GIFT_RECIPIENTS, GIFT_STATUSES, GUEST_SIDES, ROLES, RSVP_STATUSES, VENDOR_STATUSES } from "../../shared/constants";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());
/** Whole rupiah. Never store money as a float. */
const rupiah = (name: string) => bigint(name, { mode: "number" });

// Better Auth tables. Property names must match Better Auth's field names.
export const user = pgTable("user", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable("session", {
  id: id(),
  token: text("token").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: id(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("account_user_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

export const rateLimit = pgTable("rate_limit", {
  id: id(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// Application tables. Every row belongs to one wedding.
export const memberRole = pgEnum("member_role", ROLES);
export const vendorStatus = pgEnum("vendor_status", VENDOR_STATUSES);
export const guestSide = pgEnum("guest_side", GUEST_SIDES);
export const rsvpStatus = pgEnum("rsvp_status", RSVP_STATUSES);

export const giftRecipient = pgEnum("gift_recipient", GIFT_RECIPIENTS);
export const giftStatus = pgEnum("gift_status", GIFT_STATUSES);

export const weddings = pgTable("weddings", {
  id: id(),
  title: text("title").notNull(),
  weddingDate: date("wedding_date").notNull(),
  venue: text("venue"),
  totalBudget: rupiah("total_budget").notNull().default(0),
  /** Opens the public rundown page. Null while it is not shared. */
  rundownToken: text("rundown_token").unique(),
  createdAt: createdAt(),
}, (t) => [check("weddings_budget_check", sql`${t.totalBudget} >= 0`)]);

const weddingId = () => uuid("wedding_id").notNull().references(() => weddings.id, { onDelete: "cascade" });

export const members = pgTable("members", {
  weddingId: weddingId(),
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  role: memberRole("role").notNull(),
  /** Whether this person gets reminder emails for this wedding. */
  reminders: boolean("reminders").notNull().default(true),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.weddingId, t.userId] }), index("members_user_idx").on(t.userId)]);

export const invites = pgTable("invites", {
  id: id(),
  weddingId: weddingId(),
  role: memberRole("role").notNull(),
  /** SHA-256 of the token. The token itself is only shown once, in the link. */
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("invites_wedding_idx").on(t.weddingId)]);

/** One row per person per day, so a repeated cron run does not send the same email twice. */
export const reminderSends = pgTable("reminder_sends", {
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sentOn: date("sent_on").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.sentOn] })]);

export const tasks = pgTable("tasks", {
  id: id(),
  weddingId: weddingId(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  dueDate: date("due_date"),
  assigneeId: uuid("assignee_id").references(() => user.id, { onDelete: "set null" }),
  done: boolean("done").notNull().default(false),
  notes: text("notes"),
  createdAt: createdAt(),
}, (t) => [index("tasks_wedding_idx").on(t.weddingId, t.dueDate)]);

export const vendors = pgTable("vendors", {
  id: id(),
  weddingId: weddingId(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  status: vendorStatus("status").notNull().default("considering"),
  contactName: text("contact_name"),
  phone: text("phone"),
  price: rupiah("price"),
  contractUrl: text("contract_url"),
  notes: text("notes"),
  createdAt: createdAt(),
}, (t) => [index("vendors_wedding_idx").on(t.weddingId), check("vendors_price_check", sql`${t.price} >= 0`)]);

/** The files themselves are in the storage bucket, see server/utils/storage.ts. */
export const vendorFiles = pgTable("vendor_files", {
  id: id(),
  weddingId: weddingId(),
  vendorId: uuid("vendor_id").notNull().references(() => vendors.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  size: integer("size").notNull(),
  /** False until the browser has sent the whole file. */
  uploaded: boolean("uploaded").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("vendor_files_wedding_idx").on(t.weddingId), index("vendor_files_vendor_idx").on(t.vendorId)]);

export const budgetItems = pgTable("budget_items", {
  id: id(),
  weddingId: weddingId(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  planned: rupiah("planned").notNull(),
  /** Agreed price. Null until it is known. */
  actual: rupiah("actual"),
  vendorId: uuid("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [
  index("budget_items_wedding_idx").on(t.weddingId),
  check("budget_items_amount_check", sql`${t.planned} >= 0 and ${t.actual} >= 0`),
]);

export const payments = pgTable("payments", {
  id: id(),
  weddingId: weddingId(),
  budgetItemId: uuid("budget_item_id").notNull().references(() => budgetItems.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  amount: rupiah("amount").notNull(),
  dueDate: date("due_date"),
  paidOn: date("paid_on"),
  createdAt: createdAt(),
}, (t) => [
  index("payments_wedding_idx").on(t.weddingId),
  index("payments_item_idx").on(t.budgetItemId),
  check("payments_amount_check", sql`${t.amount} > 0`),
]);

export const guests = pgTable("guests", {
  id: id(),
  weddingId: weddingId(),
  name: text("name").notNull(),
  groupName: text("group_name"),
  side: guestSide("side").notNull().default("both"),
  pax: integer("pax").notNull().default(1),
  phone: text("phone"),
  rsvp: rsvpStatus("rsvp").notNull().default("pending"),
  notes: text("notes"),
  /** The same guest on the invitation site. This and the two counts are only set by a sync. */
  invitationId: uuid("invitation_id"),
  rsvpCount: integer("rsvp_count"),
  checkedInCount: integer("checked_in_count").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [
  index("guests_wedding_idx").on(t.weddingId),
  uniqueIndex("guests_invitation_idx").on(t.weddingId, t.invitationId),
  check("guests_pax_check", sql`${t.pax} between 1 and 50`),
]);

/** What happens on the wedding day. Times are HH:MM, local to the venue. */
export const rundownItems = pgTable("rundown_items", {
  id: id(),
  weddingId: weddingId(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time"),
  title: text("title").notNull(),
  /** Free text: often a relative or vendor without an account. */
  personInCharge: text("person_in_charge"),
  location: text("location"),
  notes: text("notes"),
  createdAt: createdAt(),
}, (t) => [index("rundown_items_wedding_idx").on(t.weddingId)]);

/** Seserahan: gifts the couple bring each other. */
export const gifts = pgTable("gifts", {
  id: id(),
  weddingId: weddingId(),
  name: text("name").notNull(),
  recipient: giftRecipient("recipient").notNull(),
  status: giftStatus("status").notNull().default("planned"),
  price: rupiah("price"),
  url: text("url"),
  notes: text("notes"),
  createdAt: createdAt(),
}, (t) => [index("gifts_wedding_idx").on(t.weddingId), check("gifts_price_check", sql`${t.price} >= 0`)]);

/** Optional connection to a digital invitation, which runs on its own domain. */
export const invitationLinks = pgTable("invitation_links", {
  weddingId: weddingId().primaryKey(),
  url: text("url").notNull(),
  /** Encrypted, see server/utils/secret-box.ts. */
  sealedKey: text("sealed_key").notNull(),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const membersRelations = relations(members, ({ one }) => ({
  wedding: one(weddings, { fields: [members.weddingId], references: [weddings.id] }),
  user: one(user, { fields: [members.userId], references: [user.id] }),
}));
