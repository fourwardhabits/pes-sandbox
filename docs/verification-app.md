# Verification App: founder steps and acceptance tests

Nothing here changes behaviour until step 5. Until then the gate posts with `GITHUB_TOKEN` (transitional, spoofable).

## Founder steps (about 10 minutes, after this PR is merged)
1. Create the App: GitHub > Settings > Developer settings > GitHub Apps > New GitHub App (https://github.com/settings/apps/new).
   - Name `pes-verifier-<yourname>`; Homepage URL: the repo URL; **Webhook: uncheck Active**.
   - Repository permissions: **Checks: Read and write**, Contents: Read-only, Pull requests: Read-only, Issues: Read-only. Everything else: No access.
   - "Where can this app be installed": Only on this account. Create.
2. On the App page: note the **Client ID** and **App ID** (numeric). Generate a **private key** (.pem downloads). Install App > Only select repositories > `pes-sandbox`.
3. Repo Settings > Environments > New environment `pes-verifier`; Deployment branches: **Selected branches: main**. Add secret `PES_VERIFIER_PRIVATE_KEY` = full .pem contents. Delete the local .pem afterwards.
4. Repo Settings > Secrets and variables > Actions > Variables: add `PES_VERIFIER_CLIENT_ID` = the Client ID. (Add this last; the mint step runs once it is set.)
5. Rebind the ruleset: either Settings > Rules > `Q-quality` > `pes-gate` source = your App, or run `scripts/bootstrap-repo.sh --repo OWNER/NAME --verifier-app-id <numeric App ID>`.
Never paste the key or .pem into chat or a PR.

## Acceptance tests (run after step 5; each is a throwaway PR)
| # | Test | Pass condition |
|---|------|----------------|
| 1 | Legitimate PR with all contract fields | `pes-gate` check app = pes-verifier, conclusion success |
| 2 | Candidate workflow posts a `pes-gate` success check via GITHUB_TOKEN while the real gate fails | PR stays blocked; the spoofed check does not satisfy ruleset Q |
| 3 | Candidate edits `ci.yml` to post fake `ci-test` | gate fails with "differs from base" / "not produced by ci.yml" |
| 4 | Head moves while the gate evaluates (push during run) | gate does not post; new run evaluates the new head |
| 5 | Verifier token used from a fork / non-main ref | environment `pes-verifier` refuses the secret |
| 6 | Verifier token attempts merge, review dismissal, label change, workflow write | each returns 403 |
