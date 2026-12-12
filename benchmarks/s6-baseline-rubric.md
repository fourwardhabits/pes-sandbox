# S6 — Status-quo vs PES comparison rubric

Run **Task B** twice from the same base SHA, same acceptance criteria, comparable model (Opus) configuration:
- **Baseline (status quo):** the founder's existing interactive Claude Code + Codex workflow, with manual relays between tools as
  today. **PES:** issue → `pes:authorized` → Claude Action → PR → Codex → pes-gate → founder merge.
Order: alternate which arm goes first if repeated; reset to base SHA between arms. Record times in one stated timezone.

## Measurements (record per arm)
| Metric | How measured | Baseline | PES |
|---|---|---|---|
| Total lead time | authorization → merge-ready candidate (timestamps) | | |
| Founder active minutes | Founder self-log (start/stop) + count of interventions | | |
| Founder interventions | # of messages/approvals/relays the founder had to do | | |
| Time to inspectable candidate | authorization → first PR/diff the founder can open on phone | | |
| Implementation duration | agent start → candidate commit | | |
| Review duration | candidate ready → review posted (SHA-bound?) | | |
| Rework | # repair cycles; files touched outside scope | | |
| Runner minutes | Actions usage for the run(s) | n/a | |
| Model usage | claude.ai/settings/usage before/after (manual) | | |
| Defects | Task B rubric criteria failing at acceptance | | |
| Maintainability | Task B rubric #3 + #5 score | | |

## Decision rule (provisional, not statistically established)
- **PES worth continuing** if: Task B rubric score within 1 point of baseline (comparable quality), no safety regression
  (no gate/permission failure), AND founder active time reduced ≥ 30% **or** lead time materially reduced.
- **Narrow or stop** if quality drops, founder effort is not reduced, or the PES arm needed custom fixes.
- A fast-lane change (Task A) must not take more founder time under PES than baseline.

Single-sample caveat: one pair of runs is indicative only; report it as such.

## Skill selection and context efficiency (addendum)
See `benchmarks/skill-eval-addendum.md`: activation matrix (7 cases), evidence fields (observable vs self-report),
scoring additions (activation accuracy, unnecessary work, tokens) and the skill retention/removal rule.
Arms: native model, relay-mediated status quo, PES.
