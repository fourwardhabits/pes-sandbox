# S2 diagnostic ladder (temporary)

Status: **S2 is blocked, not disproven.** Three identical failures (one with a regenerated token) show the Claude Action ends a one-turn run in under 1 s with `result: subtype=success, is_error=true, cost 0`. Do not regenerate the token or re-run the unchanged workflow. Production `claude.yml` is unchanged.

## Decision rule (from the GPT review, 2026-12-12)
| Stage A (clean Action) | CLI control (`claude -p`, same token, same binary) | Decision |
|---|---|---|
| Pass | not run | Continue ladder B-E: the first failing stage is the production-config boundary. |
| Fail | Pass | Action/SDK-specific. **Move to the supported headless `claude -p` path**; stop repairing the vendor integration. |
| Fail | Fail, class `authentication` | **Escalate to Anthropic support** and keep an attended development fallback. |
| Fail | Fail, other class | Shared entitlement/model/environment problem; act on the class. |
Never: introduce an API key, unset the action's entrypoint marker, silently substitute models, or weaken production settings to make this pass.

## Ladder (workflow `s2-diag.yml`, manual dispatch from main, one merge)
0. **Preflight** (no model call): pinned versions, runner OS, bubblewrap/socat presence and userns function, AppArmor sysctl, settings JSON validity and key list, OAuth input present / has whitespace / expected prefix (booleans), conflicting provider env present (booleans). Requires the `confirm_controls` input (founder confirms Claude extra usage off, Codex credits off, usage not at limit).
A. **Clean Action baseline**: default model, no repo config in the workspace, `--setting-sources user`, one turn, no tools.
CLI. Only if A fails: same token, binary the Action installed (Claude Code 2.1.337), empty directory, `env -i`.
B. A + `--model claude-opus-5-5`. C. B + production `permissions`. D. C + sandbox (original network allowlist, no credentials block). E. D + credential-denial (= production settings file). F. E + `api.anthropic.com` (only when earlier evidence supports it; `max_stage` default is E).
Each stage runs only if the previous passed. The founder chooses `max_stage`; later experiments need no further merge.

## Output policy
Only `scripts/s2-sanitize.mjs` output is published: variant, versions, configured/reported model, is_error, api_error_status, api_error_type, api_error_origin, terminal_reason, durations, turns, model_usage_present, diagnostic_response_matched, a coarse class, and the key NAMES present on the result record. Values must be booleans, bounded integers or strict enum matches, else `n/a`. No result text, no execution record, no artifact upload, no `show_full_output`. `total_cost_usd=0` / empty `modelUsage` do not prove no request was attempted. If the pinned version omits a field, the line shows `n/a`; that limitation is the finding, not a reason to enable raw logging.

## Source findings at pinned revision d305b0f2 (read locally; GPT could not fetch it)
- **Auth/init:** the action bundles Claude Code **2.1.337** (installed with the vendor installer) and Agent SDK **0.3.337**; it appends `~/.local/bin` to PATH. `validate-env.ts` only checks that one of API key / OAuth token / federation is present; a token is never tested before the model call. `claude_code_oauth_token` is passed as env `CLAUDE_CODE_OAUTH_TOKEN`. A bad or unentitled token therefore first fails inside the SDK's first API call.
- **CLAUDE_CODE_ENTRYPOINT:** `parse-sdk-options.ts:303` sets `env.CLAUDE_CODE_ENTRYPOINT = "claude-code-github-action"` unconditionally in the SDK's env (also `CLAUDE_CODE_ACTION=1`). It cannot be overridden from workflow inputs. Upstream #2134 attributes a billing rejection to this marker; unverified for us. The CLI control runs without it, which is the point of the comparison.
- **Settings/sandbox parsing:** the `settings` input is JSON or a file path, merged over `~/.claude/settings.json` (user scope) with `enableAllProjectMcpServers: true` forced. The SDK is started with `settingSources: ["user","project","local"]` unless `--setting-sources` is given, so **omitting `settings` does not exclude the repo's `.claude/settings.json`**; the ladder passes `--setting-sources user` and deletes repo config from the workspace. The action does not parse the `sandbox` block; Claude Code does. The "Install subprocess isolation dependencies" (bubblewrap, socat, AppArmor sysctl) step runs only when `allowed_non_write_users` is set, so on a plain runner sandbox dependencies are whatever the image has (preflight records this).
- **Where the error text is swallowed:** (1) `run-claude-sdk.ts sanitizeSdkOutput` prints only subtype, is_error, duration, turns, cost, denial count and context sizes; the `result`, `errors`, `error` and API status fields are dropped unless `show_full_output` is true. (2) The thrown error is the fixed string `result is_error:true`; `errors[]` is printed only if the SDK supplies it, and a `success/is_error` result carries its message in `result`, not `errors`. (3) The full message list, including the result text, is written to `$RUNNER_TEMP/claude-execution-output.json` and exposed as output `execution_file`; the sanitizer reads that file on the runner and emits only allowlisted fields.
- **Other:** `WorkflowValidationSkipError` skips the action on PRs that change the workflow file, so the ladder must run from main (hence the merge).

## Related upstream issues
anthropics/claude-code-action #2047, #2134 (billing/entrypoint), #1613, #1614 (OAuth 401), #1759, #1720, #880 (sanitization hides cause).

## Operational note (2026-12-12)
Head 7b640f5b was refreshed with this docs-only commit: its pes-gate check was filed in a pre-policy pull_request_target suite that ended startup_failure and cannot be re-run, so the merge box treated pes-gate as not reported. See HANDOFF (PR #9 probe).
