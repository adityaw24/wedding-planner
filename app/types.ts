import type { budgetItems, gifts, guests, payments, rundownItems, tasks, vendors } from "~~/server/db/schema";

type Row<T extends { $inferSelect: object }> = Omit<T["$inferSelect"], "createdAt" | "weddingId">;
export type Task = Row<typeof tasks>;
export type Vendor = Row<typeof vendors>;
export type BudgetItem = Row<typeof budgetItems>;
export type Payment = Row<typeof payments>;
export type Guest = Row<typeof guests>;
export type RundownItem = Row<typeof rundownItems>;
export type Gift = Row<typeof gifts>;
export type VendorFile = { id: string; vendorId: string; name: string; size: number };
