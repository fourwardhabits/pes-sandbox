import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTiles, tileKey } from "../../src/domain/tiles.ts";

test("parses suited and honor tiles", () => {
  assert.deepEqual(parseTiles("1b 9c E R").map(tileKey), ["1b", "9c", "E", "R"]);
});

test("rejects invalid tiles", () => {
  assert.throws(() => parseTiles("0b"), /Invalid tile/);
  assert.throws(() => parseTiles("1x"), /Invalid tile/);
});
