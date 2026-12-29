import type { GiftStatus } from "./constants";

type Item = { id: string; planned: number; actual: number | null };
type Payment = { budgetItemId: string; amount: number; paidOn: string | null };
type Gift = { price: number | null; status: GiftStatus };

/** What the gift list (seserahan) adds to the budget. A gift that has been bought counts as paid. */
export function summarizeGifts(gifts: Gift[]) {
  const sum = (list: Gift[]) => list.reduce((total, g) => total + (g.price ?? 0), 0);
  const bought = gifts.filter((g) => g.status !== "planned");
  return { total: sum(gifts), paid: sum(bought), count: gifts.length, bought: bought.length, unpriced: gifts.filter((g) => g.price == null).length };
}

export function summarizeBudget(items: Item[], payments: Payment[], gifts: Gift[]) {
  const giftList = summarizeGifts(gifts);
  let planned = giftList.total;
  let committed = giftList.total;
  let paid = giftList.paid;
  for (const item of items) {
    planned += item.planned;
    // Until the real price is known, the plan is the best estimate.
    committed += item.actual ?? item.planned;
  }
  for (const payment of payments) if (payment.paidOn) paid += payment.amount;
  return { planned, committed, paid, unpaid: Math.max(committed - paid, 0) };
}
