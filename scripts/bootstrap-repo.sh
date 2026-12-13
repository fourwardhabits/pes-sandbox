#!/usr/bin/env bash
# bootstrap-repo.sh — one-time repository setup for the PES sandbox: labels + the two branch rulesets.
#
# Usage:   scripts/bootstrap-repo.sh --repo OWNER/NAME [--dry-run] [--verifier-app-id NUMERIC_APP_ID]
#
# - Requires an authenticated GitHub CLI (`gh auth status`) whose account can administer the repository.
#   The script never reads, prints or stores a token; `gh` handles authentication itself.
# - --dry-run prints every action it would take and makes NO gh/network call.
# - Idempotent: labels are created or updated by name; rulesets are created, or updated in place when one with the
#   same name already exists. Re-running converges to the same state. Nothing is ever deleted.
# - Scope: labels (.github/labels.yml) and rulesets (.github/rulesets/*.json) only. It does not change Actions
#   settings, secrets, variables, environments, Apps or billing; do those in the GitHub UI (see README).
#
# After running for real, open Settings -> Rules -> Rulesets and confirm that the three required checks of ruleset Q
# show source "GitHub Actions" (integration_id 15368 is an assumption) and that ruleset M's bypass is
# "Repository admin, for pull requests only".
set -euo pipefail

REPO=""
DRY=0
VERIFIER_APP_ID=""
while [ $# -gt 0 ]; do
  case "$1" in
    --repo) REPO="${2:-}"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    --verifier-app-id) VERIFIER_APP_ID="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,19p' "$0"; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

if ! [[ "$REPO" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
  echo "error: --repo OWNER/NAME is required" >&2; exit 2
fi

if [ -n "$VERIFIER_APP_ID" ] && ! [[ "$VERIFIER_APP_ID" =~ ^[0-9]+$ ]]; then
  echo "error: --verifier-app-id must be the numeric App ID (not the client ID)" >&2; exit 2
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LABELS="$ROOT/.github/labels.yml"
RULESETS=("$ROOT/.github/rulesets/ruleset-q-quality.json" "$ROOT/.github/rulesets/ruleset-m-merge-authority.json")

for f in "$LABELS" "${RULESETS[@]}"; do
  [ -f "$f" ] || { echo "error: missing $f" >&2; exit 1; }
done
command -v jq >/dev/null || { echo "error: jq is required" >&2; exit 1; }

say() { if [ "$DRY" = 1 ]; then echo "[dry-run] $*"; else echo "$*"; fi; }

if [ "$DRY" = 0 ]; then
  command -v gh >/dev/null || { echo "error: gh is required" >&2; exit 1; }
  gh auth status >/dev/null 2>&1 || { echo "error: gh is not authenticated; run 'gh auth login' first" >&2; exit 1; }
fi

# --- labels -----------------------------------------------------------------------------------------------------
# labels.yml holds one flow-style mapping per line: - { name: "x", color: "abcdef", description: "text" }
parse_label() { # prints: name<TAB>color<TAB>description
  sed -nE 's/^- \{ *name: *"([^"]*)", *color: *"([0-9a-fA-F]{6})", *description: *"([^"]*)" *\}.*$/\1\t\2\t\3/p' <<<"$1"
}

n_labels=0
while IFS= read -r line; do
  case "$line" in "- {"*) ;; *) continue ;; esac
  rec="$(parse_label "$line")"
  [ -n "$rec" ] || { echo "error: cannot parse label line: $line" >&2; exit 1; }
  IFS=$'\t' read -r name color desc <<<"$rec"
  n_labels=$((n_labels + 1))
  enc="$(jq -rn --arg v "$name" '$v|@uri')"
  if [ "$DRY" = 1 ]; then
    say "upsert label '$name' (#$color)"
    continue
  fi
  if gh api "repos/$REPO/labels/$enc" >/dev/null 2>&1; then
    gh api -X PATCH "repos/$REPO/labels/$enc" -f "new_name=$name" -f "color=$color" -f "description=$desc" >/dev/null
    say "updated label '$name'"
  else
    gh api -X POST "repos/$REPO/labels" -f "name=$name" -f "color=$color" -f "description=$desc" >/dev/null
    say "created label '$name'"
  fi
done <"$LABELS"
say "labels processed: $n_labels"

# --- rulesets ---------------------------------------------------------------------------------------------------
existing_json="[]"
if [ "$DRY" = 0 ]; then
  existing_json="$(gh api --paginate "repos/$REPO/rulesets" | jq -s 'add // []')"
fi

for file in "${RULESETS[@]}"; do
  rs_name="$(jq -r '.name' "$file")"
  jq -e '.name and .target and .enforcement and .rules' "$file" >/dev/null || { echo "error: invalid ruleset file $file" >&2; exit 1; }
  if [ -n "$VERIFIER_APP_ID" ]; then  # bind ONLY pes-gate to the verification App; ci-* stay on GitHub Actions
    tmp="$(mktemp)"; jq --argjson a "$VERIFIER_APP_ID" '(.rules[]? | select(.type=="required_status_checks") | .parameters.required_status_checks[] | select(.context=="pes-gate") | .integration_id) = $a' "$file" > "$tmp"; file="$tmp"
  fi
  if [ "$DRY" = 1 ]; then
    say "upsert ruleset '$rs_name' from $(basename "$file") (POST if absent, PUT if a ruleset with this name exists)"
    continue
  fi
  id="$(jq -r --arg n "$rs_name" '[.[] | select(.name == $n)][0].id // empty' <<<"$existing_json")"
  if [ -n "$id" ]; then
    gh api -X PUT "repos/$REPO/rulesets/$id" --input "$file" >/dev/null
    say "updated ruleset '$rs_name' (id $id)"
  else
    gh api -X POST "repos/$REPO/rulesets" --input "$file" >/dev/null
    say "created ruleset '$rs_name'"
  fi
done

say "done. Manual checks: ruleset Q required-check source = GitHub Actions; ruleset M bypass = Repository admin (pull requests only)."
