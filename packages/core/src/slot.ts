import type { SlotKind, SlotTemplate } from "./refine.ts";

/** The gap a refinement left in the input, e.g. for the house number in `Vesterbrogade |, 1620 København V`. */
export interface Slot {
  /** Index in the input value where the slot starts. */
  start: number;
  /** Index in the input value where the slot ends. */
  end: number;
  /** What the gap is waiting for: a `houseNumber`, or a `unit` (floor and door). */
  kind: SlotKind;
  /** What the user has typed into the slot so far. */
  text: string;
}

/** Find the slot in `value`, or `null` once the user has edited outside it. */
export function readSlot(value: string, template: SlotTemplate): Slot | null {
  const { before, after } = template;
  if (value.length < before.length + after.length) return null;
  if (!value.startsWith(before) || !value.endsWith(after)) return null;
  const start = before.length;
  const end = value.length - after.length;
  return { start, end, kind: template.kind, text: value.slice(start, end) };
}
