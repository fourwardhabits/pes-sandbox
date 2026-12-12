#!/usr/bin/env node
// Diff-scoped verification selector.
// Usage: node scripts/affected.mjs [--base <ref>] [--run] [--json]
//   Changed files come from `git diff --name-only <base>...HEAD` (default base: origin/main, else main).
//   Output: changed files, their reverse-dependency closure, and the test files to run.
//   Any change to config/tooling (package*.json, tsconfig, scripts/, build.mjs, fixtures/) selects ALL tests.
import { execFileSync } from "node:child_process";
import { dependentsOf, listFiles } from "./graph.mjs";

const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
let base = baseIdx >= 0 ? args[baseIdx + 1] : null;
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
if (!base) {
  try { git("rev-parse", "--verify", "origin/main"); base = "origin/main"; } catch { base = "main"; }
}
const changed = git("diff", "--name-only", `${base}...HEAD`).split("\n").filter(Boolean);
const GLOBAL = /^(package(-lock)?\.json|tsconfig\.json|build\.mjs|\.npmrc|\.nvmrc|scripts\/|fixtures\/|\.github\/)/;
const allTests = listFiles().filter((f) => /\.test\.(ts|mjs)$/.test(f));

let mode, closure, tests;
if (changed.some((f) => GLOBAL.test(f))) {
  mode = "full"; closure = changed; tests = allTests;
} else {
  mode = "scoped";
  closure = dependentsOf(changed.filter((f) => /^(src|tests)\//.test(f)));
  tests = closure.filter((f) => allTests.includes(f));
}
const result = { base, mode, changed, reviewScope: closure, tests, skipped: allTests.filter((t) => !tests.includes(t)) };

if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
else {
  console.log(`base=${base} mode=${mode}`);
  console.log(`changed:      ${changed.join(", ") || "(none)"}`);
  console.log(`review scope: ${closure.join(", ") || "(none)"}`);
  console.log(`tests run:    ${tests.join(", ") || "(none)"}`);
  console.log(`tests skipped:${result.skipped.length ? " " + result.skipped.join(", ") : " (none)"}`);
}
if (args.includes("--run")) {
  if (!tests.length) { console.log("No affected tests; nothing to run."); process.exit(0); }
  execFileSync(process.execPath, ["--test", ...tests], { stdio: "inherit" });
}
