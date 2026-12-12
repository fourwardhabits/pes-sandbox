import { test } from "node:test";
import assert from "node:assert/strict";
import { reconcile } from "../../.github/pes-gate/reconcile.mjs";

test("(simulated) detects missed handoff, duplicate candidates and cancelled-with-open-PR", () => {
  const r = reconcile({
    tasks: [{ number: 1, labels: ["pes:authorized"] }, { number: 2, labels: ["pes:authorized"] }, { number: 3, labels: ["pes:authorized", "pes:cancelled"] }],
    pulls: [{ headRef: "claude/issue-2-a", state: "open" }, { headRef: "claude/issue-2-b", state: "open" }, { headRef: "claude/issue-3-a", state: "open" }],
    runs: [],
  });
  assert.deepEqual(r.map((x) => [x.issue, x.finding.split(" ")[0]]), [[1, "authorized"], [2, "duplicate"], [3, "cancelled"]]);
});
