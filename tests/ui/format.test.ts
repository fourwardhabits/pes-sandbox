import { test } from "node:test";
import assert from "node:assert/strict";
import { lineLabel, totalLabel } from "../../src/ui/format.ts";

test("labels known fan lines", () => {
  assert.equal(lineLabel("all-one-suit"), "All One Suit");
  assert.equal(lineLabel("dragon-pung"), "Dragon Pung");
  assert.equal(lineLabel("chicken"), "Chicken Hand");
});

test("title-cases unknown kebab-case fan ids", () => {
  assert.equal(lineLabel("all-pungs"), "All Pungs");
  assert.equal(lineLabel("zimo"), "Zimo");
  assert.equal(lineLabel("unknown-id"), "Unknown Id");
  assert.equal(lineLabel("constructor"), "Constructor");
});

test("renders total for plural fan counts", () => {
  assert.equal(totalLabel({ lines: [], total: 7 }), "7 fans");
});
