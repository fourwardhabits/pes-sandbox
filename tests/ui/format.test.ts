import { test } from "node:test";
import assert from "node:assert/strict";
import { lineLabel, totalLabel } from "../../src/ui/format.ts";

test("labels known fan lines", () => {
  assert.equal(lineLabel("all-one-suit"), "All One Suit");
  assert.equal(lineLabel("unknown-id"), "unknown-id");
});

test("renders total for plural fan counts", () => {
  assert.equal(totalLabel({ lines: [], total: 7 }), "7 fans");
});
