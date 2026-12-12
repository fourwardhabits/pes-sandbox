// Domain helper: build Hand objects from compact synthetic fixture notation.
import type { Hand, Meld } from "./hand.ts";
import { parseTiles, type Tile } from "./tiles.ts";

export interface HandFixture {
  id: string;
  melds: { type: Meld["type"]; tiles: string }[];
  pair: string;
  expectedTotal: number;
}

export function handFromFixture(f: HandFixture): Hand {
  const melds = f.melds.map((m) => ({ type: m.type, tiles: parseTiles(m.tiles) }) as Meld);
  const pair = parseTiles(f.pair) as [Tile, Tile];
  return { melds, pair };
}
