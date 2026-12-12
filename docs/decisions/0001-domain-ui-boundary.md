# 0001 — Domain logic is independent of UI and frameworks

- Status: accepted (sandbox)
- Date: 2026-12-10
- Risk tier: standard

## Problem
Rules logic (the future Mahjong engine) must be testable in isolation and reusable across UI shells (PWA, Android wrapper).

## Alternatives considered
1. Convention only (review catches violations). 2. Separate package/workspace. 3. One repo, mechanically checked boundary.

## Decision
Option 3: `src/domain/` may import only `src/domain/` and `node:` built-ins; no DOM globals. UI may import domain.

## Consequences
Cheap to enforce; domain stays portable. A separate package can come later if reuse demands it.

## Enforcement
`scripts/check-boundaries.mjs`, run as required check `ci-boundaries`.
