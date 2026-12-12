// Minimal static import graph for src/ and tests/ (no dependencies).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";

const ROOTS = ["src", "tests"];
const EXT = /\.(ts|mjs|js|json)$/;
const IMPORT_RE = /(?:import|export)\s+(?:[^"';]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

export function listFiles(root = process.cwd()) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (EXT.test(name)) out.push(relative(root, p));
    }
  };
  for (const r of ROOTS) if (existsSync(join(root, r))) walk(join(root, r));
  return out.sort();
}

/** Returns Map<file, {specifier, resolved|null}[]> */
export function importsOf(file, root = process.cwd()) {
  if (file.endsWith(".json")) return [];
  const src = readFileSync(join(root, file), "utf8");
  const found = [];
  for (const m of src.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2];
    const resolved = spec.startsWith(".") ? relative(root, resolve(root, dirname(file), spec)) : null;
    found.push({ specifier: spec, resolved });
  }
  return found;
}

/** Reverse-dependency closure: every file that (transitively) imports any of `changed`. */
export function dependentsOf(changed, root = process.cwd()) {
  const files = listFiles(root);
  const reverse = new Map();
  for (const f of files) {
    for (const { resolved } of importsOf(f, root)) {
      if (!resolved) continue;
      if (!reverse.has(resolved)) reverse.set(resolved, new Set());
      reverse.get(resolved).add(f);
    }
  }
  const seen = new Set(changed);
  const queue = [...changed];
  while (queue.length) {
    const cur = queue.shift();
    for (const dep of reverse.get(cur) ?? []) if (!seen.has(dep)) { seen.add(dep); queue.push(dep); }
  }
  return [...seen].sort();
}
