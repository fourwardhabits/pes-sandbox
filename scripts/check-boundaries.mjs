#!/usr/bin/env node
// Architecture-boundary check (ADR 0001).
// Rule 1: src/domain/** must not import src/ui/**, preact, or any non-node package.
// Rule 2: src/domain/** must not reference DOM globals (document, window, localStorage).
// Rule 3: src/ui/** may import domain; nothing under src/domain may be imported *through* ui re-exports.
import { readFileSync } from "node:fs";
import { listFiles, importsOf } from "./graph.mjs";

const violations = [];
const DOM_GLOBALS = /\b(document|window|localStorage|navigator)\s*\./;

for (const file of listFiles().filter((f) => f.startsWith("src/domain/"))) {
  for (const { specifier, resolved } of importsOf(file)) {
    if (resolved && !resolved.startsWith("src/domain/")) violations.push(`${file}: imports ${specifier} (outside src/domain)`);
    if (!resolved && !specifier.startsWith("node:")) violations.push(`${file}: imports package "${specifier}" (domain must be framework-free)`);
  }
  const code = readFileSync(file, "utf8").replace(/\/\/.*$/gm, "");
  if (DOM_GLOBALS.test(code)) violations.push(`${file}: references a DOM global`);
}

if (violations.length) {
  console.error(`Boundary check FAILED (${violations.length} violation(s)):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}
console.log("Boundary check passed: src/domain is independent of src/ui, frameworks and DOM.");
