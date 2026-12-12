// Domain layer: synthetic hand evaluation. Not authoritative Hong Kong rules.
import { type Tile, tileKey } from "./tiles.ts";

export type Meld =
  | { type: "chow"; tiles: [Tile, Tile, Tile] }
  | { type: "pung"; tiles: [Tile, Tile, Tile] }
  | { type: "kong"; tiles: [Tile, Tile, Tile, Tile] };

export interface Hand {
  melds: Meld[];
  pair: [Tile, Tile];
}

export interface FanLine {
  id: string;
  fan: number;
}

export interface Evaluation {
  lines: FanLine[];
  total: number;
}

function allTiles(hand: Hand): Tile[] {
  return [...hand.melds.flatMap((m) => m.tiles as Tile[]), ...hand.pair];
}

export function isValidShape(hand: Hand): boolean {
  if (hand.melds.length !== 4) return false;
  if (tileKey(hand.pair[0]) !== tileKey(hand.pair[1])) return false;
  for (const m of hand.melds) {
    const keys = m.tiles.map(tileKey);
    if (m.type === "pung" || m.type === "kong") {
      if (new Set(keys).size !== 1) return false;
    } else {
      const [a, b, c] = m.tiles;
      if (a.kind !== "suited" || b.kind !== "suited" || c.kind !== "suited") return false;
      if (a.suit !== b.suit || b.suit !== c.suit) return false;
      const ranks = [a.rank, b.rank, c.rank].sort((x, y) => x - y);
      if (ranks[1] !== ranks[0]! + 1 || ranks[2] !== ranks[1]! + 1) return false;
    }
  }
  return true;
}

export function isAllOneSuit(hand: Hand): boolean {
  const tiles = allTiles(hand);
  const first = tiles[0];
  if (!first || first.kind !== "suited") return false;
  return tiles.every((t) => t.kind === "suited" && t.suit === first.suit);
}

export function countDragonPungs(hand: Hand): number {
  return hand.melds.filter(
    (m) => (m.type === "pung" || m.type === "kong") && m.tiles[0].kind === "honor" && ["R", "G", "H"].includes(m.tiles[0].honor),
  ).length;
}

/** Synthetic scoring table used only by the PES fixture. */
export function evaluate(hand: Hand): Evaluation {
  if (!isValidShape(hand)) throw new Error("Invalid hand shape");
  const lines: FanLine[] = [];
  if (isAllOneSuit(hand)) lines.push({ id: "all-one-suit", fan: 7 });
  const dragons = countDragonPungs(hand);
  if (dragons > 0) lines.push({ id: "dragon-pung", fan: dragons });
  if (lines.length === 0) lines.push({ id: "chicken", fan: 0 });
  return { lines, total: lines.reduce((s, l) => s + l.fan, 0) };
}
