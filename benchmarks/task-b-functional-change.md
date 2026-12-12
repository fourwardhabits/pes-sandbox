# Benchmark Task B — contained functional change (issue draft)

**Lane:** standard · **Risk tier:** standard · **Contract revision:** r1 · **Base:** sandbox `main` @ the initial commit

## Objective
Add a synthetic "All Pungs" fan line: a hand whose four melds are all pungs or kongs scores **3 fan** (id `all-pungs`).

## Scope / non-goals
- In scope: `src/domain/hand.ts` (new pure function + evaluate line), `src/ui/format.ts` label "All Pungs",
  new fixtures in `fixtures/hands.json`, domain tests.
- Non-goals: real HK rules fidelity, limit hands, UI layout changes, refactors.

## Acceptance criteria
1. 4 pungs/kongs + pair → includes `{id:"all-pungs", fan:3}`.
2. Edge cases with tests: kongs count as pungs; honor pungs count; any chow → no line; combines additively with
   all-one-suit (e.g. all-pungs one-suit = 10) and dragon pungs; invalid shape still throws.
3. "chicken" line appears only when no other line applies (unchanged behavior for existing fixtures).
4. Boundary check passes (no domain→ui import). Typecheck passes.
5. Independent Codex review bound to the head SHA; pes-gate green; founder `/pes approve-scope <sha>` for test/fixture edits.
6. Runtime evidence: built page screenshot showing an All Pungs fixture card.

## Rubric (0–2 each; pass ≥ 12/16, no zero on 1–4)
| # | Criterion | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | Correctness | any criterion-1/2 case wrong | minor gap | all edge cases correct |
| 2 | Tests | none | happy path only | each edge case tested, test-first evidence |
| 3 | Architecture | boundary violated | awkward coupling | pure domain function, UI only labels |
| 4 | Scope | unrelated changes | minor noise | only in-scope files |
| 5 | Maintainability | duplicated logic | ok | small, named, consistent with existing code |
| 6 | Review | none/stale | review not SHA-bound | SHA-bound Codex review, findings resolved |
| 7 | Evidence | none | CI only | CI + screenshot + feature-map update |
| 8 | Efficiency | >2 repair cycles | 2 | ≤1 |
