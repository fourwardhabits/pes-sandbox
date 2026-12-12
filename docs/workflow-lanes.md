# Workflow lanes

| Lane | Use for | Flow | Codex review | Required |
| --- | --- | --- | --- | --- |
| direct | Attended copy/styling/simple fixes | Interactive session → PR (description = contract) | advisory | ci-test, ci-boundaries, pes-gate; founder merge (Ruleset M) |
| fast | Contained unattended fixes | Issue `risk:fast` + `pes:authorized` → Claude Action → PR | advisory | same |
| standard | Functional change, defined scope | Spec issue → plan → implement → review | required, SHA-bound | same |
| exploration | Creative/architectural uncertainty | Alternatives/prototypes → decision → implement | required | same + ADR if architecture |
| high-risk | Security, auth, migrations, workflows | Impact analysis → founder approval → expanded verification | required | same + ADR |
| incident | Failure | Triage → reproduce → contain → repair → prevent | required | same |

Founder acceptance = the founder's merge via Ruleset M bypass (PR-only). No GitHub approvals are required, so founder-authored
direct-lane PRs are not deadlocked. If a Claude cloud session can exercise the founder's merge authority (spike 5A/S3), the
direct lane must route through the restricted App instead (review amendment).

Targets: fast ≈15 min (25 max), standard ≈45 min (60 max), max 2 repair cycles, one unattended slot, ≤2 unfinished tasks.
