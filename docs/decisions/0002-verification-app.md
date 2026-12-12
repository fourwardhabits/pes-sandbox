# 0002 — Dedicated verification App binds the `pes-gate` check

- Status: proposed
- Date: 2026-12-12
- Risk tier: high-risk

## Problem
Observed in S4: a candidate workflow on a PR branch can post a check named `pes-gate` that ruleset Q accepts, because the real gate and the candidate both post as the `github-actions` app (id 15368). The gate can be spoofed by anyone who can push workflow files.

## Alternatives considered
1. Rely on the Workflows permission being withheld from agents (current mitigation; defence by credential scope only).
2. Provenance checks only (the gate verifies CI check runs belong to ci.yml on this head; shipped in this PR, but cannot protect `pes-gate` itself).
3. **Dedicated GitHub App** that alone posts `pes-gate`; ruleset Q requires `pes-gate` from that App id. (chosen)

## Decision
Create App `pes-verifier`: Repository permissions Checks: write, Contents/Pull requests/Issues/Metadata: read, nothing else; no webhook; installed on this repository only. Its private key lives only in environment `pes-verifier` (restricted to `main`). `pes-gate.yml` runs from the default branch, mints a short-lived token, posts the check with it, and refuses to post if the head moved during evaluation. The gate also checks that required CI checks come from `ci.yml` runs on this head and that `ci.yml` equals the base copy.

## Consequences (incl. what becomes harder)
One more App and secret to rotate. A key leak lets an attacker post `pes-gate` (blast radius: checks:write only). Candidate-changed `ci.yml` now fails the gate, so CI changes need the founder-approved path.

## Enforcement
Unit tests for `checkProvenance`; acceptance tests in `docs/verification-app.md`; ruleset Q `integration_id` for `pes-gate` = verifier App id (set by `scripts/bootstrap-repo.sh --verifier-app-id`).
