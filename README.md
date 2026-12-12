# pes-sandbox

**Synthetic fixture only. Not production.** This repository is a proof-of-concept test bed for an agent-assisted
pull-request workflow. It contains no real product code, no real data and no credentials. The "app" is a small,
invented Mahjong-like hand scorer (TypeScript + Preact) with synthetic fixtures. It is not authoritative game rules.

## What is here

- `src/domain/` pure scoring logic, `src/ui/` Preact presentation, `fixtures/` synthetic data, `tests/` node:test suites.
- `.github/` workflows, issue/PR templates, two branch rulesets (JSON) and the `pes-gate` policy script.
- `.claude/` Claude Code settings (credential-deny layer) and pinned third-party skills (see `THIRD_PARTY_NOTICES.md`).
- `android/` a Capacitor wrapper used only to check that a debug APK builds. No APK is committed.

## How the gate works

Every change reaches `main` through a pull request. Three required checks must pass on the PR's head commit:

1. `ci-test`: typecheck, tests (diff-scoped on PRs), build. Secret-free, read-only token.
2. `ci-boundaries`: domain code must not import UI, npm packages or DOM globals (`npm run check:boundaries`).
3. `pes-gate`: a trusted script (`.github/pes-gate/gate.mjs`) that always runs the **default branch's** copy and never runs PR code. It checks
   the PR contract (risk tier, task, revision), that the task is authorized and not cancelled, that agents did not edit
   `.github/`, `AGENTS.md` or `CLAUDE.md`, that high-risk changes carry an ADR, that required checks come from GitHub Actions on the head
   SHA, and that an independent Codex review names the head SHA. Changes to tests, scripts, the gate or dependencies need the
   repository owner's comment `/pes approve-scope <head-sha>`.

Two rulesets back this up: `Q-quality` (required checks, no bypass) and `M-merge-authority` (only a repository admin can merge,
pull requests only). Everything above the repo-local policy is **unverified on GitHub** until the live spikes (S1–S7) run;
the unit tests exercise the gate against simulated inputs only. See `docs/`.

## Quick start

```
npm ci --ignore-scripts
npm run check      # typecheck, boundaries, skills validation, tests
npm run build
```

Repository setup after creating the GitHub repo (labels + rulesets, idempotent, supports `--dry-run`):
`scripts/bootstrap-repo.sh --repo OWNER/NAME --dry-run`.

## Licence

Original code and documents: MIT (`LICENSE`). Vendored third-party files keep their own licences; see
`THIRD_PARTY_NOTICES.md`.
