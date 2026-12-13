// UI layer: presentation helpers. May depend on domain; never the reverse.
import type { Evaluation } from "../domain/hand.ts";

const LABELS: Record<string, string> = {
  "all-one-suit": "All One Suit",
  "dragon-pung": "Dragon Pung",
  chicken: "Chicken Hand",
};

export function lineLabel(id: string): string {
  return LABELS[id] ?? id.replace(/(^|-)([a-z])/g, (_, sep: string, c: string) => (sep ? " " : "") + c.toUpperCase());
}

// NOTE (benchmark Task A seed): pluralisation is intentionally wrong for 1 fan.
export function totalLabel(e: Evaluation): string {
  return `${e.total} fans`;
}
