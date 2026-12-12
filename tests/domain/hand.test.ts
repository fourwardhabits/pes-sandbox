import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, isValidShape } from "../../src/domain/hand.ts";
import { handFromFixture, type HandFixture } from "../../src/domain/fixtures.ts";
import hands from "../../fixtures/hands.json" with { type: "json" };

for (const f of hands as HandFixture[]) {
  test(`fixture ${f.id} scores ${f.expectedTotal}`, () => {
    assert.equal(evaluate(handFromFixture(f)).total, f.expectedTotal);
  });
}

test("rejects a non-consecutive chow", () => {
  const bad = handFromFixture({
    id: "bad",
    melds: [
      { type: "chow", tiles: "1b2b4b" },
      { type: "pung", tiles: "EEE" },
      { type: "pung", tiles: "SSS" },
      { type: "pung", tiles: "WWW" },
    ],
    pair: "NN",
    expectedTotal: 0,
  });
  assert.equal(isValidShape(bad), false);
  assert.throws(() => evaluate(bad), /Invalid hand shape/);
});
