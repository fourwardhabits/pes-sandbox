# Claude Code credential-deny layer (`.claude/settings.json`)

**Status: configured, UNVERIFIED.** Nothing here has run inside the GitHub Action yet. Treat it as one soft layer; the hard
controls are the rulesets, the restricted App token, `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` and `pes-gate`. Verification
is spike S2 (synthetic canary secret, boolean-only checks, never real values).

Only keys documented at https://code.claude.com/docs/en/permissions and https://code.claude.com/docs/en/settings-reference are used.

| Goal | Setting | Notes |
| --- | --- | --- |
| No reading `.env*`, `~/.ssh`, `~/.config/gh`, `~/.git-credentials`, `/proc/*/environ` via file tools | `permissions.deny` `Read(...)` rules | Read/Edit rules use gitignore syntax; `~/` = home, `//path` = absolute |
| No `env` / `printenv`, no `/proc/*/environ` via shell | `Bash(env)`, `Bash(env *)`, `Bash(printenv …)`, `Bash(* /proc/*/environ*)` | Bash deny rules match the common invocation form only (not `/usr/bin/env`, `sh -c`) — soft |
| No curl/wget | `Bash(curl *)`, `Bash(wget *)` | Bash rules cannot allowlist hosts, so all curl/wget is denied; host allowlisting is done by the sandbox below |
| Network allowlist | `sandbox.network.allowedDomains` (registry.npmjs.org, github.com) | Applies to sandboxed Bash commands |
| No force-push, no push to main, no merge via CLI/API | `Bash(git push --force *)`, `-f`, `--force-with-lease`, `git push origin main …`, `gh pr merge *`, `gh api *` | Soft control; rulesets are the hard control |
| Sandbox file reads | `sandbox.filesystem.denyRead` | Paths use sandbox prefixes (`/` absolute, `~/` home) |
| Hide credential files / env vars from sandboxed commands | `sandbox.credentials.files` and `.envVars` with `mode: deny` | Needs the sandbox (bubblewrap + socat on Linux) |
| Do not let the agent escape the sandbox or edit its own guardrails | `sandbox.allowUnsandboxedCommands: false`; `Edit(.github/**)`, `Edit(.claude/settings*.json)` | |

Known limits (from the docs): the Bash sandbox is not a security boundary; in Anthropic-hosted (cloud) sessions the sandbox
settings may not be enforced; `failIfUnavailable` is deliberately **not** set because the sandbox is unproven on
`ubuntu-latest` (decide after S2). `Write(...)` rules from the earlier draft were replaced by `Edit(...)`, which covers all edit tools.
