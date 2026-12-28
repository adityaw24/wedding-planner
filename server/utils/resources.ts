import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import type { H3Event } from "h3";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { z } from "zod";
import { budgetItemSchema, giftSchema, guestSchema, paymentSchema, rundownSchema, taskSchema, vendorSchema } from "../../shared/schemas";
import { budgetItems, gifts, guests, members, payments, rundownItems, tasks, vendors } from "../db/schema";

type ResourceTable = PgTable & { id: PgColumn; weddingId: PgColumn };
type Resource = {
  table: ResourceTable;
  schema: z.ZodObject;
  orderBy: (PgColumn | SQL)[];
  /** Fields that point at another row, which must belong to the same wedding. */
  references?: Record<string, { table: PgTable; weddingId: PgColumn; key: PgColumn }>;
};

const RESOURCES: Record<string, Resource> = {
  tasks: {
    table: tasks,
    schema: taskSchema,
    orderBy: [asc(tasks.done), asc(tasks.dueDate), asc(tasks.createdAt), asc(tasks.id)],
    references: { assigneeId: { table: members, weddingId: members.weddingId, key: members.userId } },
  },
  vendors: { table: vendors, schema: vendorSchema, orderBy: [asc(vendors.category), asc(vendors.name)] },
  budget: {
    table: budgetItems,
    schema: budgetItemSchema,
    orderBy: [asc(budgetItems.category), asc(budgetItems.name)],
    references: { vendorId: { table: vendors, weddingId: vendors.weddingId, key: vendors.id } },
  },
  payments: {
    table: payments,
    schema: paymentSchema,
    orderBy: [desc(payments.paidOn), asc(payments.dueDate), asc(payments.createdAt)],
    references: { budgetItemId: { table: budgetItems, weddingId: budgetItems.weddingId, key: budgetItems.id } },
  },
  rundown: { table: rundownItems, schema: rundownSchema, orderBy: [asc(rundownItems.startTime), asc(rundownItems.createdAt), asc(rundownItems.id)] },
  gifts: { table: gifts, schema: giftSchema, orderBy: [asc(gifts.createdAt), asc(gifts.name)] },
  guests: { table: guests, schema: guestSchema, orderBy: [asc(guests.name), asc(guests.id)] },
};

export function requireResource(event: H3Event): Resource {
  const name = getRouterParam(event, "resource") ?? "";
  if (!Object.hasOwn(RESOURCES, name)) throw notFound();
  return RESOURCES[name]!;
}

export async function checkReferences(resource: Resource, weddingId: string, values: Record<string, unknown>) {
  for (const [field, target] of Object.entries(resource.references ?? {})) {
    const value = values[field];
    if (value == null) continue;
    const rows = await useDb()
      .select({ key: target.key })
      .from(target.table)
      .where(and(eq(target.weddingId, weddingId), eq(target.key, value)))
      .limit(1);
    if (!rows.length) throw createError({ statusCode: 400, message: `${field}: tidak ada di pernikahan ini` });
  }
}
