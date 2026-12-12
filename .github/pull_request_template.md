<!-- The first three lines are read by pes-gate. Keep the exact labels. -->
Risk tier: direct | fast | standard | exploration | high-risk | incident
Task: #<issue>  (omit for direct lane)
Contract revision: <r#>  (omit for direct lane)

## Change
<!-- Smallest coherent change. For the direct lane, this description IS the task contract. -->

## Acceptance evidence
- [ ] Relevant CI green on head SHA (ci-test is diff-scoped; its job summary lists the review scope)
- [ ] Rendered evidence for UI changes (screenshot or artifact link)
- [ ] ADR added under `docs/decisions/` if architecture changed
- [ ] If tests/, scripts/, gate or dependencies changed: founder comment `/pes approve-scope <head-sha>`

## Review scope
<!-- Review = diff + dependents listed by `node scripts/affected.mjs`. -->

## Not verified / limitations
