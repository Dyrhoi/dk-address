import type { Place, SearchKind, Suggestion } from "@dk-address/client";

/** What the empty gap at the caret is waiting for. */
export type SlotKind = "houseNumber" | "unit";

/**
 * The text around the gap a refinement leaves at the caret. While the input still starts
 * with `before` and ends with `after`, whatever sits between them is the slot.
 */
export interface SlotTemplate {
  before: string;
  after: string;
  kind: SlotKind;
  /** Set for `houseNumber` slots: the street the house number belongs to. */
  streetId?: string;
}

export type SelectionPlan =
  | {
      /** Not done yet: put `value` in the input, move the caret, keep the list open and search again. */
      action: "refine";
      value: string;
      caret: number;
      template: SlotTemplate | null;
    }
  | {
      /** Done: put `value` in the input, close the list and look up the details. */
      action: "complete";
      value: string;
      caret: number;
    };

function refine(before: string, after: string, kind: SlotKind, streetId?: string): SelectionPlan {
  return {
    action: "refine",
    value: before + after,
    caret: before.length,
    template: streetId ? { before, after, kind, streetId } : { before, after, kind },
  };
}

function refineAtEnd(value: string): SelectionPlan {
  return { action: "refine", value, caret: value.length, template: null };
}

function complete(value: string): SelectionPlan {
  return { action: "complete", value, caret: value.length };
}

/**
 * Decide what picking a suggestion does to the input. The gap uses KDS's own punctuation,
 * so typing into it produces the canonical title:
 *
 *     street         Vesterbrogade |, 1620 København V
 *     access address Vesterbrogade 28, |, 1620 København V   (address search only)
 */
export function planSelection(suggestion: Suggestion, kind: SearchKind): SelectionPlan {
  switch (suggestion.type) {
    case "streetName":
      return refineAtEnd(`${suggestion.streetName} `);
    case "streetNameNumber":
      return refineAtEnd(suggestion.label);
    case "street":
      return refine(
        `${suggestion.streetName} `,
        `, ${suggestion.postal.code} ${suggestion.postal.name}`,
        "houseNumber",
        suggestion.id,
      );
    case "accessAddress": {
      if (kind === "accessAddress") return complete(suggestion.label);
      const prefix = `${suggestion.streetName} ${suggestion.houseNumber}, `;
      if (!suggestion.label.startsWith(prefix)) return refineAtEnd(suggestion.label);
      return refine(prefix, `, ${suggestion.label.slice(prefix.length)}`, "unit");
    }
    case "address":
      return complete(suggestion.label);
  }
}

/**
 * The house-number gap around a picked address's house number, as in
 * `Vesterbrogade |28|, st. 1, 1620 København V`. Editing the number then matches the street's
 * house numbers by prefix, as after a street pick, where KDS would only match whole numbers.
 * `null` when `value` doesn't start with the street and house number.
 */
export function pickedHouseNumber(value: string, place: Place): SlotTemplate | null {
  const before = `${place.streetName} `;
  const rest = value.slice(before.length + place.houseNumber.length);
  if (!place.streetId || !value.startsWith(before + place.houseNumber)) return null;
  if (rest !== "" && !rest.startsWith(",")) return null;
  return { before, after: rest, kind: "houseNumber", streetId: place.streetId };
}
