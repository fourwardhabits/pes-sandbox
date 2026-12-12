#!/usr/bin/env node
// Structural validation of repo-local Claude skills against the documented Agent Skills format:
// SKILL.md with YAML frontmatter; `name` (lowercase, digits, hyphens, <=64, == directory) and
// `description` (non-empty, <=1024). Also: no hooks, no executable files, lock hashes match.
// This proves well-formedness only. Discovery and invocation by Claude remain UNVERIFIED (S2).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const DIR = ".claude/skills";
const lock = JSON.parse(readFileSync(join(DIR, "SKILLS.lock.json"), "utf8"));
const problems = [];
for (const s of lock.skills) {
  const d = join(DIR, s.name);
  const md = readFileSync(join(d, "SKILL.md"), "utf8");
  const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { problems.push(`${s.name}: missing frontmatter`); continue; }
  const field = (k) => fm[1].match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1]?.replace(/^["']|["']$/g, "").trim();
  const name = field("name"), desc = field("description");
  if (name !== s.name) problems.push(`${s.name}: frontmatter name "${name}" != directory`);
  if (!/^[a-z0-9-]{1,64}$/.test(name ?? "")) problems.push(`${s.name}: invalid name`);
  if (!desc || desc.length > 1024) problems.push(`${s.name}: description missing or >1024 chars`);
  if (/^hooks:/m.test(fm[1])) problems.push(`${s.name}: declares hooks`);
  for (const [rel, sha] of Object.entries(s.files_sha256)) {
    const p = join(d, rel);
    if (!existsSync(p)) { problems.push(`${s.name}: missing ${rel}`); continue; }
    if (createHash("sha256").update(readFileSync(p)).digest("hex") !== sha) problems.push(`${s.name}: hash mismatch ${rel}`);
    if (statSync(p).mode & 0o111) problems.push(`${s.name}: executable file ${rel}`);
  }
  for (const ref of md.matchAll(/\]\((?!https?:)([^)#\s]+)\)/g)) {
    if (existsSync(join(d, ref[1]))) continue;
    if (ref[1].startsWith("../")) console.warn(`warn ${s.name}: link escapes skill dir (upstream plugin doc not vendored): ${ref[1]}`);
    else problems.push(`${s.name}: broken link ${ref[1]}`);
  }
  const dmi = field("disable-model-invocation");
  console.log(`ok  ${s.name.padEnd(28)} ${s.commit.slice(0, 7)} ${s.license}  desc=${desc?.length ?? 0}ch${dmi ? `  disable-model-invocation=${dmi} (user-invoked only)` : ""}`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`${lock.skills.length} skills structurally valid; lock hashes match; no hooks; no executables.`);
