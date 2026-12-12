import { test } from "node:test";
import assert from "node:assert/strict";
import { ScoreCard } from "../../src/ui/ScoreCard.ts";

test("ScoreCard renders one list item per fan line and a total", () => {
  const vnode = ScoreCard({ title: "t", evaluation: { lines: [{ id: "chicken", fan: 0 }], total: 0 } });
  assert.equal(vnode.type, "section");
  const children = (vnode.props as { children: unknown[] }).children;
  assert.equal(children.length, 3);
});
