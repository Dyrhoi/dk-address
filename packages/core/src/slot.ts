import type { SlotKind, SlotTemplate } from "./refine.ts";

export interface Slot {
  /** Index in the input value where the slot starts. */
  start: number;
  /** Index in the input value where the slot ends. */
  end: number;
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
