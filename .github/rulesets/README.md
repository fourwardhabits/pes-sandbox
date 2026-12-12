# Rulesets (files only — not applied)

Two-ruleset design, chosen over a single "one independent human approval" rule because GitHub forbids self-approval and would deadlock founder-authored
direct-lane PRs. Founder authority = the founder's merge via the Ruleset M bypass; revision binding = `pes-gate` on head SHA.

- `ruleset-q-quality.json`: no bypass actors. PR required, 0 approvals, stale-review dismissal, conversation resolution,
  strict up-to-date, required checks `ci-test`, `ci-boundaries`, `pes-gate` with expected source GitHub Actions
  (`integration_id` 15368 = the GitHub Actions app; **verify in the UI** when importing), no force-push/deletion.
- `ruleset-m-merge-authority.json`: only "Restrict updates"; bypass = Repository admin role (`actor_id` 5) in
  "For pull requests only" mode.

Import: repo Settings → Rules → Rulesets → New ruleset → Import a ruleset → choose file. Requires a **public** repo on
GitHub Free or a paid plan for a private one. Unverified until spike 1A: that Restrict updates blocks API merges by
a non-bypass App, and whether GitHub Mobile can perform the bypass merge.
