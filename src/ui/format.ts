// UI layer: presentation helpers. May depend on domain; never the reverse.
import type { Evaluation } from "../domain/hand.ts";

const LABELS: Record<string, string> = {
  "all-one-suit": "All One Suit",
  "dragon-pung": "Dragon Pung",
  chicken: "Chicken Hand",
};

export function lineLabel(id: string): string {
  if (Object.hasOwn(LABELS, id)) return LABELS[id];
  if (!/^[a-z]+(?:-[a-z]+)*$/.test(id)) return id;
  return id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
}

// NOTE (benchmark Task A seed): pluralisation is intentionally wrong for 1 fan.
export function totalLabel(e: Evaluation): string {
  return `${e.total} fans`;
}
