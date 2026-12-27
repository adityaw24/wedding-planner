import type { budgetItems, guests, payments, tasks, vendors } from "~~/server/db/schema";

type Row<T extends { $inferSelect: object }> = Omit<T["$inferSelect"], "createdAt" | "weddingId">;
export type Task = Row<typeof tasks>;
export type Vendor = Row<typeof vendors>;
export type BudgetItem = Row<typeof budgetItems>;
export type Payment = Row<typeof payments>;
export type Guest = Row<typeof guests>;
