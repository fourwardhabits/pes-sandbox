// Domain layer: pure logic. MUST NOT import from src/ui, preact or DOM APIs.
// Enforced by scripts/check-boundaries.mjs (ADR 0001).

export type Suit = "b" | "c" | "d"; // bamboo, characters, dots (synthetic notation)
export type Honor = "E" | "S" | "W" | "N" | "R" | "G" | "H"; // winds + dragons

export type Tile =
  | { kind: "suited"; suit: Suit; rank: number }
  | { kind: "honor"; honor: Honor };

const HONORS: readonly Honor[] = ["E", "S", "W", "N", "R", "G", "H"];

/** Parse compact notation, e.g. "1b2b3b E E E". Whitespace is ignored. */
export function parseTiles(input: string): Tile[] {
  const compact = input.replace(/\s+/g, "");
  const tiles: Tile[] = [];
  let i = 0;
  while (i < compact.length) {
    const ch = compact[i]!;
    if ((HONORS as readonly string[]).includes(ch)) {
      tiles.push({ kind: "honor", honor: ch as Honor });
      i += 1;
      continue;
    }
    const rank = Number(ch);
    const suit = compact[i + 1];
    if (!Number.isInteger(rank) || rank < 1 || rank > 9 || (suit !== "b" && suit !== "c" && suit !== "d")) {
      throw new Error(`Invalid tile at position ${i}: "${compact.slice(i, i + 2)}"`);
    }
    tiles.push({ kind: "suited", suit, rank });
    i += 2;
  }
  return tiles;
}

export function tileKey(t: Tile): string {
  return t.kind === "honor" ? t.honor : `${t.rank}${t.suit}`;
}

export function sameTile(a: Tile, b: Tile): boolean {
  return tileKey(a) === tileKey(b);
}
