import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, classify } from "../../scripts/s2-sanitize.mjs";

const SECRET = "sk-ant-oat01-SUPERSECRET";
const init = { type: "system", subtype: "init", model: "claude-opus-5-5" };

test("401 record: allowlisted fields only, text never emitted", () => {
  const rec = [init, { type: "result", subtype: "success", is_error: true, api_error_status: 401, error: "authentication_failed", terminal_reason: "api_error", num_turns: 1, duration_ms: 77, total_cost_usd: 0, modelUsage: {}, result: "Failed to authenticate. " + SECRET }];
  const s = summarize(rec, { variant: "A", ccVersion: "2.1.337", configuredModel: "default" });
  assert.equal(s.class, "authentication");
  assert.equal(s.api_error_status, 401);
  assert.equal(s.api_error_type, "authentication_failed");
  assert.equal(s.model_usage_present, false);
  assert.equal(s.diagnostic_response_matched, false);
  assert.ok(!JSON.stringify(s).includes(SECRET));
  assert.ok(!JSON.stringify(s).includes("Failed to authenticate"));
});

test("success record", () => {
  const s = summarize([init, { type: "result", subtype: "success", is_error: false, num_turns: 1, duration_ms: 900, duration_api_ms: 700, modelUsage: { "claude-opus-5-5": {} }, result: "PES_DIAGNOSTIC_OK" }]);
  assert.equal(s.class, "ok");
  assert.equal(s.diagnostic_response_matched, true);
  assert.equal(s.model_usage_present, true);
});

test("non-enum strings are suppressed, not echoed", () => {
  const s = summarize([{ type: "result", is_error: true, error: "Bad Thing: " + SECRET, terminal_reason: "x y z", result: "" }]);
  assert.equal(s.api_error_type, "n/a");
  assert.equal(s.terminal_reason, "n/a");
  assert.ok(!JSON.stringify(s).includes(SECRET));
});

test("injected model/version values are bounded", () => {
  const s = summarize([], { variant: "A; echo $SECRET", ccVersion: "2.1.337 && env", configuredModel: "m o d e l" });
  assert.equal(s.claude_code_version, "n/a");
  assert.equal(s.configured_model, "n/a");
  assert.match(s.variant, /^[A-Za-z0-9_-]+$/);
  assert.equal(s.class, "no-result-record");
});

test("classification falls back to keywords without emitting text", () => {
  assert.equal(classify({ isError: true, text: "sandbox init failed: bwrap" }), "local-runtime-sandbox");
  assert.equal(classify({ isError: true, status: 429 }), "rate-or-usage-limit");
  assert.equal(classify({ isError: true, text: "???" }), "unknown");
});
