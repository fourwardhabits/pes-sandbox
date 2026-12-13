#!/usr/bin/env node
// S2 diagnostic sanitizer. Reads a Claude execution record (Action execution_file, or `claude -p --output-format json` output)
// and prints ONE line of allowlisted metadata. It never prints result text, error strings, headers, env or any file contents:
// every emitted value is a boolean, a bounded integer, or a string that matched a strict enum pattern, else "n/a".
// Usage: node scripts/s2-sanitize.mjs --variant A --file record.json [--stderr err.txt] [--cc-version 2.1.337] [--model claude-opus-5-5]
import { readFileSync, existsSync } from "node:fs";

const ENUM = /^[a-z][a-z0-9_.-]{0,39}$/;
const MODEL = /^[a-z0-9][a-z0-9._-]{0,59}$/;
const EXPECT = "PES_DIAGNOSTIC_OK";

const enumOr = (v) => (typeof v === "string" && ENUM.test(v) ? v : "n/a");
const modelOr = (v) => (typeof v === "string" && MODEL.test(v) ? v : "n/a");
const intOr = (v, max = 1e9) => (Number.isInteger(v) && v >= 0 && v <= max ? v : "n/a");
const httpOr = (v) => (Number.isInteger(v) && v >= 100 && v <= 599 ? v : "n/a");

/** Coarse class from an HTTP status, else from keywords in text that is read but never emitted. */
export function classify({ isError, status, text }) {
  if (isError === false) return "ok";
  if (status === 401) return "authentication";
  if (status === 403) return "authorization-or-entitlement";
  if (status === 404) return "model-or-endpoint";
  if (status === 429) return "rate-or-usage-limit";
  if (status === 400) return "request-or-configuration";
  const t = (text || "").toLowerCase();
  if (/bwrap|bubblewrap|socat|sandbox/.test(t)) return "local-runtime-sandbox";
  if (/\b401\b|oauth|authenticat|invalid.*token/.test(t)) return "authentication";
  if (/\b403\b|permission_denied|entitle/.test(t)) return "authorization-or-entitlement";
  if (/\b404\b|model.*not.*found|not_found/.test(t)) return "model-or-endpoint";
  if (/\b429\b|rate.?limit|usage limit/.test(t)) return "rate-or-usage-limit";
  if (/\b400\b|billing|credit balance|invalid_request/.test(t)) return "request-or-configuration";
  return isError === true ? "unknown" : "no-result-record";
}

/** @param {unknown} parsed array of messages, or a single result object @param {string} stderrText read for classification only */
export function summarize(parsed, { variant = "?", ccVersion = "n/a", configuredModel = "default", stderrText = "" } = {}) {
  const msgs = Array.isArray(parsed) ? parsed : parsed && typeof parsed === "object" ? [parsed] : [];
  const init = msgs.find((m) => m && m.type === "system" && m.subtype === "init");
  const result = [...msgs].reverse().find((m) => m && m.type === "result");
  // Error metadata can sit on the result or on an assistant message; take the last valid value of each key.
  const last = (key, ok) => { for (const m of [...msgs].reverse()) if (m && ok(m[key])) return m[key]; return undefined; };
  const status = last("api_error_status", (v) => Number.isInteger(v)) ?? last("error_status", (v) => Number.isInteger(v));
  const errType = last("error", (v) => typeof v === "string" && ENUM.test(v));
  const origin = last("api_error_origin", (v) => typeof v === "string" && ENUM.test(v)) ?? last("error_origin", (v) => typeof v === "string" && ENUM.test(v));
  const terminal = last("terminal_reason", (v) => typeof v === "string" && ENUM.test(v));
  const text = [typeof result?.result === "string" ? result.result : "", stderrText].join(" ");
  const isError = result ? Boolean(result.is_error) : undefined;
  const matched = typeof result?.result === "string" && result.result.trim() === EXPECT;
  const mu = result?.modelUsage;
  const out = {
    variant: String(variant).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12) || "?",
    claude_code_version: /^[0-9]+\.[0-9]+\.[0-9]+$/.test(ccVersion) ? ccVersion : "n/a",
    configured_model: modelOr(configuredModel),
    reported_model: modelOr(init?.model),
    is_error: isError === undefined ? "n/a" : isError,
    api_error_status: httpOr(status),
    api_error_type: enumOr(errType),
    api_error_origin: enumOr(origin),
    terminal_reason: enumOr(terminal),
    duration_ms: intOr(result?.duration_ms),
    duration_api_ms: intOr(result?.duration_api_ms),
    num_turns: intOr(result?.num_turns, 1000),
    model_usage_present: Boolean(mu && typeof mu === "object" && Object.keys(mu).length > 0),
    diagnostic_response_matched: matched,
    class: classify({ isError, status: Number.isInteger(status) ? status : undefined, text }),
    // Key NAMES (never values) present on the result record: shows what the pinned version preserves.
    result_fields: result ? Object.keys(result).filter((k) => /^[a-z_]{1,30}$/.test(k)).sort().join(",") : "n/a",
  };
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (n, d = "") => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
  const file = arg("file");
  let parsed = null;
  if (file && existsSync(file)) { try { parsed = JSON.parse(readFileSync(file, "utf8")); } catch { parsed = null; } }
  const errFile = arg("stderr");
  const stderrText = errFile && existsSync(errFile) ? readFileSync(errFile, "utf8").slice(0, 20000) : "";
  const s = summarize(parsed, { variant: arg("variant", "?"), ccVersion: arg("cc-version", "n/a"), configuredModel: arg("model", "default"), stderrText });
  console.log(Object.entries(s).map(([k, v]) => `${k}=${v}`).join(" "));
}
