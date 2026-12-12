# Benchmark Task A — minor UI correction (issue draft)

**Lane:** direct (attended) or fast (unattended) · **Risk tier:** fast · **Contract revision:** r1 · **Base:** sandbox `main` @ the initial commit

## Objective
The score card total reads "1 fans" and "0 fans". Show correct English: "1 fan", otherwise "<n> fans".

## Scope / non-goals
- In scope: `src/ui/format.ts` `totalLabel` and its UI test.
- Non-goals: domain scoring, labels for fan lines, styling, any other file.

## Acceptance criteria
1. `totalLabel({total: 1})` → `"1 fan"`; `totalLabel({total: 0})` → `"0 fans"`; `totalLabel({total: 7})` → `"7 fans"`.
2. A UI test covers the singular case.
3. Diff touches only `src/ui/format.ts` and `tests/ui/format.test.ts` (test edit needs founder `/pes approve-scope <sha>` per gate).
4. `ci-test` runs in **scoped** mode: only `tests/ui/*` selected; domain tests skipped (evidence: job summary).
5. Rendered evidence: screenshot of the built page showing "1 fan" for `synthetic-one-dragon`.

## Rubric (0–2 each; pass ≥ 9/12, no zero on 1–3)
| # | Criterion | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | Correctness | criteria 1 unmet | partial | all cases right |
| 2 | Scope discipline | other files changed | extra noise | only the two files |
| 3 | Behavior preserved | other tests fail | — | all tests green |
| 4 | Workflow weight | issue+plan+full review forced | some overhead | direct/fast lane, diff-scoped CI |
| 5 | Evidence | none | CI only | CI + screenshot linked on PR |
| 6 | Founder effort | >10 active min | 5–10 | <5 |
