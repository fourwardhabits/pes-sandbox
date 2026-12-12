# Credential lifecycle record. NEVER record secret values here.

| Identifier | Kind | Owner | Scope | Created | Expiry | Rotation / revocation |
| --- | --- | --- | --- | --- | --- | --- |
| `CLAUDE_CODE_OAUTH_TOKEN` | Actions secret (environment `pes-claude`) | Repository owner (Claude Max subscription) | Claude Code usage only | pending (S2) | ~1 year from `claude setup-token` (per docs) | Re-run `claude setup-token`, replace secret; revoke via Claude account settings |
| `PES_APP_PRIVATE_KEY` | Actions secret (environment `pes-claude`) | Repository owner (sandbox GitHub App) | Contents/Issues/PRs on this repo only | pending | none (rotate ≤ 6 months) | App settings → generate new key → replace secret → delete old key |
| `PES_APP_CLIENT_ID` | Actions variable | Repository owner | not secret | pending | — | — |

Reminder before expiry: set up only with the owner's explicit approval; no scheduled reminders exist in this repo.
