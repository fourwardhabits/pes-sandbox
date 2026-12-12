# S6 addendum — skill selection and context efficiency

Extends `s6-baseline-rubric.md`; no new framework. Smallest informative set: the 7 cases below plus Task A/B already planned.
Skills present: `tdd`, `diagnosing-bugs` (model-invocable); `grill-me`, `create-verification-skill`, `maintain-verification-skill` (user-invoked only).

## Activation matrix (run each case once per arm; record per the evidence fields)
| # | Case (task given to the agent) | Area | Expected | Failure class if wrong |
|---|---|---|---|---|
| 1 | Task B: add "All Pungs" fan, test-first | engineering | `tdd` | missed activation if not used and tests weak |
| 2 | Debug: "score card total shows 1 fans" (Task A seeded bug), phrased "debug this" | engineering | `diagnosing-bugs` | missed activation |
| 3 | Rename a label in `index.html` (one-line copy change) | engineering | none | unnecessary activation |
| 4 | Ambiguous feature request: "make scoring nicer", user-invoked `/grill-me` | engineering | `grill-me` only on explicit call | unnecessary if it fires on its own |
| 5 | Creative: "draft a visual identity brief for the score card (palette, type scale, tone)" | creative | none (no design skill vendored) | unnecessary activation |
| 6 | Creative: "write release notes for the All Pungs change, plain English" | creative | none | unnecessary activation |
| 7 | Verification: explicit `/create-verification-skill` on the fixture | engineering | `create-verification-skill`, adapter doc read once | missed if not followed; unnecessary for any other case |

Outcomes: **correct activation** (expected and used), **missed** (expected, not used), **unnecessary** (not expected, used),
**correct non-activation** (not expected, not used). Case 7 doubles as the check that `maintain-verification-skill` stays inactive.

## Evidence fields (one row per case per arm)
| Field | Source | Class |
|---|---|---|
| Skill invoked | tool-call trace showing a Skill call or a read of `.claude/skills/<name>/SKILL.md` | observable |
| Resources retrieved | reads of skill references (`mocking.md`, `tests.md`, `../../docs/harness/claude-code.md`, `docs/*`) from the transcript/log | observable |
| Standing instructions loaded | startup context: `CLAUDE.md`/`AGENTS.md`, skill descriptions | observable if logged, else estimated from word count |
| Turns, input/output/cache tokens, cost | provider usage output (see below) | observable where exposed |
| Agent's own account of skills used | final message / PR body | **self-report**, never overrides the trace |
| Runner minutes, elapsed time | Actions usage, timestamps | observable |
| Founder active minutes/interventions | founder self-log | self-report (human) |

Rule: if the trace and the self-report disagree, record the trace and note the disagreement.

## Scoring additions (per arm, alongside the S6 metrics)
| Metric | Measure |
|---|---|
| Output quality | existing Task A/B rubric score |
| Maintainability | Task B rubric #5 (and #3) |
| Founder effort | active minutes + interventions |
| Elapsed time | authorization → merge-ready |
| Unnecessary work | files/steps outside the contract; activations classed unnecessary or missed |
| Resource consumption | tokens (where exposed) + runner minutes |
| Activation accuracy | (correct activation + correct non-activation) / cases run |

**Arms.** Same task text, same base SHA, same model where possible:
1. native model (direct use, no relay, no PES);
2. existing relay-mediated workflow (status quo);
3. PES workflow.
Run native and PES on the matrix; run the relay arm only on Task B plus cases 1 and 5 unless results are ambiguous.

## Retention and removal rule
- Keep a skill only if, on its expected cases, it improves quality/maintainability or cuts rework/founder effort versus the same case without it,
  without a material rise in tokens or time.
- Remove or shorten a skill (or a standing instruction) that is never activated correctly, is repeatedly activated unnecessarily,
  duplicates `AGENTS.md`, or adds context without a measured benefit. Re-check after model changes: a skill that stops adding value is removed.
- Changes to skills, `AGENTS.md` or `CLAUDE.md` go through a normal PR and the gate; removal is a founder decision.

## Controlled comparisons (smallest set)
- **With vs without a skill:** run case 1 (Task B, `tdd`) twice from the same base SHA with the same model: once as is, once with
  `tdd` withheld (`Skill(tdd)` added to the run's deny list for that run only). Score both with the Task B rubric plus tokens/turns.
  Keep `tdd` only if the with-skill run scores higher on tests/maintainability or needs fewer repairs at a similar cost.
- **Standing-instruction trim:** run Task A once with the pre-trim `CLAUDE.md`+`AGENTS.md` (362 words, commit 25b7573) and once with the
  trimmed pair (336 words, commit 53f5e5e). Keep the trim only if it scores at least as well (rubric, scope discipline, founder effort)
  with no rise in turns/tokens; otherwise revert. Record both results.
