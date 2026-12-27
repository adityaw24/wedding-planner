type Item = { id: string; planned: number; actual: number | null };
type Payment = { budgetItemId: string; amount: number; paidOn: string | null };

export function summarizeBudget(items: Item[], payments: Payment[]) {
  let planned = 0;
  let committed = 0;
  let paid = 0;
  for (const item of items) {
    planned += item.planned;
    // Until the real price is known, the plan is the best estimate.
    committed += item.actual ?? item.planned;
  }
  for (const payment of payments) if (payment.paidOn) paid += payment.amount;
  return { planned, committed, paid, unpaid: Math.max(committed - paid, 0) };
}
