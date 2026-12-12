// Unit tests of the pure pes-gate policy with SYNTHETIC inputs. These are simulated results:
// they do not demonstrate GitHub, Codex or ruleset behavior.
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, parseContract } from "../../.github/pes-gate/gate.mjs";

const H = "a".repeat(40), OLD = "b".repeat(40);
const ok = (name) => ({ name, headSha: H, conclusion: "success", app: "github-actions" });
const base = (over = {}) => ({
  pr: { number: 7, headSha: H, baseSha: "c".repeat(40), author: "pes-sandbox-agent[bot]", draft: false, labels: [],
        body: "Risk tier: standard\nTask: #3\nContract revision: r1" },
  founder: "founder-user", agents: ["pes-sandbox-agent[bot]"], codexReviewers: ["chatgpt-codex-connector[bot]"],
  checks: [ok("ci-test"), ok("ci-boundaries")],
  reviews: [{ user: "chatgpt-codex-connector[bot]", state: "COMMENTED", commitId: H }],
  changedFiles: ["src/domain/hand.ts"],
  task: { state: "open", labels: ["pes:authorized", "risk:standard"] },
  comments: [],
  ...over,
});

test("parses contract fields", () => {
  assert.deepEqual(parseContract("- Risk tier: `fast`\n- Task: #12\n- Contract revision: r2"), { tier: "fast", task: "12", contractRevision: "r2" });
});
test("happy path passes", () => { const r = evaluate(base()); assert.equal(r.pass, true, r.fail.join("; ")); });
test("missing required check output does not pass", () => {
  const r = evaluate(base({ checks: [ok("ci-test")] }));
  assert.equal(r.pass, false); assert.match(r.fail.join(), /ci-boundaries' missing/);
});
test("stale check on old SHA does not count", () => {
  const r = evaluate(base({ checks: [ok("ci-test"), { ...ok("ci-boundaries"), headSha: OLD }] }));
  assert.match(r.fail.join(), /only stale results/);
});
test("spoofed check provenance rejected", () => {
  const r = evaluate(base({ checks: [ok("ci-test"), { ...ok("ci-boundaries"), app: "pes-sandbox-agent" }] }));
  assert.match(r.fail.join(), /unexpected provenance/);
});
test("stale Codex review rejected", () => {
  const r = evaluate(base({ reviews: [{ user: "chatgpt-codex-connector[bot]", state: "COMMENTED", commitId: OLD }] }));
  assert.match(r.fail.join(), /Codex review missing/);
});
test("review amendment: timestamp-only clean comment is rejected; SHA-naming clean comment accepted", () => {
  const c = (body) => ({ user: "chatgpt-codex-connector[bot]", body, createdAt: "2026-12-10T00:05:00Z" });
  assert.equal(evaluate(base({ reviews: [], comments: [c("Codex Review: Didn't find any major issues.")] })).pass, false);
  assert.equal(evaluate(base({ reviews: [], comments: [c(`Codex Review: Didn't find any major issues. Reviewed ${H.slice(0, 7)}`)] })).pass, true);
  assert.equal(evaluate(base({ reviews: [], comments: [c(`Didn't find any major issues. Reviewed ${OLD.slice(0, 7)}`)] })).pass, false);
});
test("cancelled authorization blocks", () => {
  assert.equal(evaluate(base({ task: { state: "open", labels: ["pes:authorized", "pes:cancelled"] } })).pass, false);
  assert.equal(evaluate(base({ pr: { ...base().pr, labels: ["pes:cancelled"] } })).pass, false);
});
test("candidate cannot self-classify below task tier", () => {
  const r = evaluate(base({ pr: { ...base().pr, body: "Risk tier: fast\nTask: #3\nContract revision: r1" } }));
  assert.match(r.fail.join(), /self-classified/);
});
test("agent PR touching workflows or verification files is blocked; scope approval is founder + SHA bound", () => {
  const appr = (user, sha) => ({ user, body: `/pes approve-scope ${sha.slice(0, 7)}`, createdAt: "x" });
  const t = ["tests/domain/hand.test.ts"];
  assert.match(evaluate(base({ changedFiles: [".github/workflows/ci.yml"] })).fail.join(), /modifies .github/);
  assert.match(evaluate(base({ changedFiles: t })).fail.join(), /verification-sensitive/);
  assert.equal(evaluate(base({ changedFiles: t, comments: [appr("founder-user", H)] })).pass, true);
  assert.match(evaluate(base({ changedFiles: t, comments: [appr("founder-user", OLD)] })).fail.join(), /verification-sensitive/);
  assert.match(evaluate(base({ changedFiles: t, comments: [appr("pes-sandbox-agent[bot]", H)] })).fail.join(), /verification-sensitive/);
});
test("direct lane: founder-authored PR passes without approval; Codex advisory", () => {
  const r = evaluate(base({ pr: { ...base().pr, author: "founder-user", body: "Risk tier: direct" }, task: null, reviews: [], changedFiles: ["src/ui/format.ts"] }));
  assert.equal(r.pass, true, r.fail.join("; ")); assert.match(r.notes.join(), /advisory/);
});
test("agent cannot use the direct lane", () => {
  assert.match(evaluate(base({ pr: { ...base().pr, body: "Risk tier: direct" } })).fail.join(), /attended-only/);
});
test("high-risk requires an ADR", () => {
  const pr = { ...base().pr, author: "founder-user", body: "Risk tier: high-risk\nTask: #3\nContract revision: r1" };
  assert.match(evaluate(base({ pr, changedFiles: ["src/domain/hand.ts"] })).fail.join(), /ADR required/);
  assert.equal(evaluate(base({ pr, changedFiles: ["src/domain/hand.ts", "docs/decisions/0002-x.md"] })).pass, true);
});
