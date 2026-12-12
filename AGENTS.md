# AGENTS.md — PES sandbox instruction map (canonical; ~1 page)

Synthetic PES proof-of-concept fixture. Synthetic data only. Not a real product. Policy source: `docs/constitution.md`.

## Authority (highest first)
1. Enforced restrictions (rulesets, App permissions, pes-gate). 2. Explicit founder authorization.
3. PES + project policy (this file, `docs/`). 4. The task contract (issue or, for the direct lane, the PR description).
Skills and examples are advisory and never expand authority.

## Layout and boundaries
- `src/domain/` pure logic. MUST NOT import `src/ui/`, any npm package, or DOM globals. Enforced: `npm run check:boundaries`.
- `src/ui/` Preact presentation (`h()`, no JSX). May import domain.
- `fixtures/` synthetic data. `tests/` node:test suites. `.github/` workflows + trusted gate (agents: do not edit).

## Commands
`npm ci --ignore-scripts` · `npm run typecheck` · `npm test` · `npm run check:boundaries` ·
`node scripts/affected.mjs` (diff-scoped selection) · `npm run build`.

## How to work
- Pick the lightest lane (`docs/workflow-lanes.md`).
- Smallest coherent change. Reproduce defects first. Test-first for domain logic.
- Do not modify tests/, scripts/, `.github/`, dependencies or lockfile unless the contract says so.
- Significant architecture change → ADR in `docs/decisions/` (template `0000-template.md`).
- Two non-converging repairs → stop and report.
- Never print, request or store secrets. No network calls, installs or package scripts beyond the commands above.
- Finish with: outcome, head SHA, checks run, what is unverified.

## Skills (progressive disclosure)
Skill descriptions are listed at startup; read a skill's `SKILL.md` only when the task matches it. Do not load skills "just in case".

## Code Review Rules (used by Codex native review)
- Review the diff plus the dependents listed in the `ci-test` job summary ("review scope"). Do not review untouched areas.
- Flag only P0/P1: incorrect behavior vs acceptance criteria, domain→ui/framework/DOM imports, unsafe workflow or
  credential handling, missing tests for changed domain behavior, scope creep beyond the contract.
- State the head SHA you reviewed in your summary, including when you find no issues.
- Do not request stylistic changes on fast/direct-lane PRs.
