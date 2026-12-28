type Slot = { startTime: string; endTime: string | null };

/** Index of the item going on at `now` (HH:MM), or -1. Without an end time, an item lasts until the next one. */
export function currentSlot(slots: Slot[], now: string) {
  const index = slots.findLastIndex((slot) => slot.startTime <= now);
  const slot = slots[index];
  if (!slot) return -1;
  // An end before the start means it runs past midnight.
  if (slot.endTime && slot.endTime > slot.startTime && slot.endTime <= now) return -1;
  return index;
}
