// pes-gate: minimal integration policy not supplied natively.
// TRUST MODEL: this file is executed from the PROTECTED BASE branch via pull_request_target /
// workflow_run. It never checks out or executes candidate code. It only reads PR metadata.
// evaluate() is pure so it can be unit-tested with synthetic inputs (tests/gate/).

export const TIERS = ["direct", "fast", "standard", "exploration", "high-risk", "incident"];
const RANK = { direct: 0, fast: 1, standard: 2, exploration: 2, incident: 3, "high-risk": 3 };
const REVIEW_REQUIRED = new Set(["standard", "exploration", "high-risk", "incident"]);
export const REQUIRED_CHECKS = ["ci-test", "ci-boundaries"]; // job-level `name:` in .github/workflows/ci.yml
/**
 * Workflow-provenance check for required CI checks (pure; inputs come from the API).
 * A required check counts only if EVERY check run of that name on the head SHA is the check run of a job
 * in a run of the expected workflow file triggered by pull_request on that head SHA, and the workflow
 * definition at head is byte-identical (same blob SHA) to the one on the base branch.
 * @param {{required:string[], checkRuns:{id:number,name:string}[], runs:{id:number,path:string,event:string,headSha:string,jobs:{name:string,checkRunId:number}[]}[], workflowPath:string, headSha:string, baseBlob:string|null, headBlob:string|null}} p
 * @returns {string[]} failure messages
 */
export function checkProvenance(p) {
  const fail = [];
  const good = p.runs.filter((r) => r.path === p.workflowPath && r.event === "pull_request" && r.headSha === p.headSha);
  const bound = new Set(good.flatMap((r) => r.jobs.map((j) => j.checkRunId)));
  for (const name of p.required) {
    const same = p.checkRuns.filter((c) => c.name === name);
    const unbound = same.filter((c) => !bound.has(c.id));
    if (unbound.length) fail.push(`check '${name}' has ${unbound.length} run(s) not produced by ${p.workflowPath} on this head (possible spoof)`);
  }
  if (!p.baseBlob || !p.headBlob) fail.push(`cannot compare ${p.workflowPath} between base and head`);
  else if (p.baseBlob !== p.headBlob) fail.push(`${p.workflowPath} differs from base; CI definition changed by candidate`);
  return fail;
}

/**
 * Map Actions jobs to the Checks API check-run IDs they produced. Uses the documented `check_run_url`
 * (…/check-runs/<id>), never the job ID: the two are separate identifiers even when they happen to coincide.
 * A job without a parsable check_run_url maps to nothing, so its check cannot be bound (fail closed).
 * @param {{name:string, id?:number, check_run_url?:string}[]} jobs
 * @returns {{name:string, checkRunId:number}[]}
 */
export function jobsToCheckRuns(jobs) {
  const out = [];
  for (const j of jobs ?? []) {
    const m = /\/check-runs\/(\d+)$/.exec(j?.check_run_url ?? "");
    if (m) out.push({ name: j.name, checkRunId: Number(m[1]) });
  }
  return out;
}

export const CLEAN_RE = /no major issues|didn't find any major issues|no issues found/i; // UNVERIFIED format (S1 / spike 3A)

export function parseContract(body = "") {
  const get = (label) => body.match(new RegExp(`^\\s*[-*]?\\s*${label}\\s*:\\s*(.+)$`, "im"))?.[1]?.trim();
  const tier = get("Risk tier")?.toLowerCase().replace(/[`*]/g, "").split(/\s/)[0];
  return { tier: TIERS.includes(tier) ? tier : null, task: get("Task")?.match(/#(\d+)/)?.[1] ?? null, contractRevision: get("Contract revision") ?? null };
}

/**
 * @param {object} i
 * @param {{number:number, headSha:string, baseSha:string, author:string, body:string, labels:string[], draft:boolean}} i.pr
 * @param {string} i.founder           founder login (repo variable PES_FOUNDER_LOGIN)
 * @param {string[]} i.agents          unattended agent logins (e.g. the sandbox App bot)
 * @param {string[]} i.codexReviewers  logins accepted as native Codex review
 * @param {{name:string, headSha:string, conclusion:string|null, app:string}[]} i.checks
 * @param {{user:string, state:string, commitId:string}[]} i.reviews
 * @param {string[]} i.changedFiles
 * @param {{labels:string[], state:string}|null} i.task  linked authorized issue, if any
 * @param {{user:string, body:string, createdAt:string}[]} [i.comments]  PR issue comments
 * @param {number} [i.unresolvedBlockingThreads]
 */
export function evaluate(i) {
  const fail = [];
  const notes = [];
  const { pr } = i;
  const contract = parseContract(pr.body);
  const agentAuthored = i.agents.includes(pr.author);

  if (pr.draft) fail.push("PR is a draft");
  if (pr.labels.includes("pes:cancelled")) fail.push("authorization cancelled (pes:cancelled)");
  if (!contract.tier) fail.push("missing or unknown 'Risk tier:' in PR description");

  // Lanes other than direct need an authorized task contract.
  if (contract.tier && contract.tier !== "direct") {
    if (!contract.task) fail.push("missing 'Task: #N' contract reference");
    if (!contract.contractRevision) fail.push("missing 'Contract revision:'");
    if (!i.task) fail.push("linked task not found");
    else {
      if (i.task.state !== "open") fail.push("linked task is not open (cancelled or closed)");
      if (i.task.labels.includes("pes:cancelled")) fail.push("linked task cancelled");
      if (!i.task.labels.includes("pes:authorized")) fail.push("linked task lacks pes:authorized");
      const issueTier = i.task.labels.find((l) => l.startsWith("risk:"))?.slice(5);
      if (issueTier && RANK[contract.tier] < RANK[issueTier]) fail.push(`candidate self-classified below task tier (${contract.tier} < ${issueTier})`);
    }
  }
  if (agentAuthored && contract.tier === "direct") fail.push("direct lane is attended-only; agent-authored PR cannot use it");

  // Scope: workflow / policy changes are always high-risk and never agent-authored.
  const touchesPolicy = i.changedFiles.some((f) => f.startsWith(".github/") || f === "AGENTS.md" || f === "CLAUDE.md");
  if (touchesPolicy && agentAuthored) fail.push("agent-authored PR modifies .github/ or instruction files");
  if (touchesPolicy && contract.tier && contract.tier !== "high-risk") fail.push("policy/workflow change must be classified high-risk");

  // ADR requirement.
  if ((contract.tier === "high-risk" || pr.labels.includes("pes:architecture")) && !i.changedFiles.some((f) => /^docs\/decisions\/\d{4}-.+\.md$/.test(f) && !f.endsWith("0000-template.md")))
    fail.push("ADR required (docs/decisions/NNNN-*.md) but none changed");

  // Required checks: must exist, be bound to head SHA, come from the expected app, and succeed.
  for (const name of REQUIRED_CHECKS) {
    const runs = i.checks.filter((c) => c.name === name);
    const onHead = runs.filter((c) => c.headSha === pr.headSha);
    if (!onHead.length) { fail.push(`required check '${name}' missing for head ${pr.headSha.slice(0, 7)}${runs.length ? " (only stale results)" : ""}`); continue; }
    if (onHead.some((c) => c.app !== "github-actions")) fail.push(`check '${name}' has unexpected provenance`);
    if (!onHead.every((c) => c.conclusion === "success")) fail.push(`check '${name}' not successful`);
  }

  // Independent review evidence bound to head SHA. Evidence rule from design review
  //:
  //  (a) findings case: Codex PR review with commit_id == head and no unresolved P0/P1 thread;
  //  (b) clean case: Codex clean-result comment created after head became current (weaker; timing-based).
  // Reactions never count.
  const current = i.reviews.filter((r) => r.commitId === pr.headSha);
  const stale = i.reviews.filter((r) => r.commitId !== pr.headSha);
  if (stale.length) notes.push(`${stale.length} stale review(s) ignored`);
  if (current.some((r) => r.state === "CHANGES_REQUESTED")) fail.push("unresolved blocking review on head");
  if ((i.unresolvedBlockingThreads ?? 0) > 0) fail.push(`${i.unresolvedBlockingThreads} unresolved P0/P1 review thread(s)`);
  const codexReview = current.some((r) => i.codexReviewers.includes(r.user));
  // review amendment: timestamp-only attribution of clean comments is REJECTED.
  // A clean comment counts only if it explicitly names the head SHA (>= 7 hex chars).
  const namesHead = (body) => (body.match(/\b[0-9a-f]{7,40}\b/g) ?? []).some((h) => pr.headSha.startsWith(h));
  const codexClean = (i.comments ?? []).some((c) => i.codexReviewers.includes(c.user) && CLEAN_RE.test(c.body) && namesHead(c.body));
  const codexOnHead = codexReview || codexClean;
  if (codexClean && !codexReview) notes.push("Codex evidence is a SHA-naming clean comment (format UNVERIFIED until S1)");
  if (contract.tier && REVIEW_REQUIRED.has(contract.tier) && !codexOnHead) fail.push("independent Codex review missing or not bound to head SHA (unverified)");
  if (contract.tier && !REVIEW_REQUIRED.has(contract.tier) && !codexOnHead) notes.push("Codex review advisory for this lane (none on head)");

  // Founder authority: NOT a GitHub approval. Per design review, the founder's
  // merge through Ruleset M (Restrict updates, admin bypass "for pull requests only") IS the founder
  // approval; required approvals = 0 so founder-authored direct-lane PRs are not deadlocked.
  // Agents' approvals never count toward anything.
  if (current.some((r) => r.state === "APPROVED" && i.agents.includes(r.user))) notes.push("agent approval present and ignored");

  // Sensitive scope (design review; review amendment "explicit, revision-bound authorization"):
  // changes to tests/, scripts/, gate code or dependencies need a FOUNDER comment
  // "/pes approve-scope <sha>" naming the current head SHA. A label is not enough.
  const sensitive = i.changedFiles.filter((f) => /^(tests\/|scripts\/|\.github\/pes-gate\/|package(-lock)?\.json$|\.npmrc$)/.test(f));
  const scopeOk = (i.comments ?? []).some((c) => {
    const m = c.user === i.founder && c.body.match(/^\/pes approve-scope\s+([0-9a-f]{7,40})\b/m);
    return Boolean(m) && pr.headSha.startsWith(m[1]);
  });
  if (sensitive.length && !scopeOk) fail.push(`verification-sensitive files changed (${sensitive.join(", ")}) without founder '/pes approve-scope <head-sha>'`);

  if (!pr.baseSha) fail.push("base revision unknown");
  for (const f of i.provenanceFail ?? []) fail.push(f);
  return { pass: fail.length === 0, tier: contract.tier, headSha: pr.headSha, baseSha: pr.baseSha ?? null, fail, notes };
}

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${path}`);
  return res.json();
}

async function ghPost(path, body) {
  const token = process.env.PES_VERIFIER_TOKEN || process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for POST ${path}`);
  return res.json();
}

export async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const prNumber = Number(process.env.PES_PR_NUMBER);
  if (!repo) throw new Error("GITHUB_REPOSITORY is required");
  if (!prNumber) { console.log("No PR associated with this event; nothing to evaluate."); return; }
  const p = await gh(`/repos/${repo}/pulls/${prNumber}`);
  const pr = { number: p.number, headSha: p.head.sha, baseSha: p.base.sha, author: p.user.login, body: p.body ?? "", labels: p.labels.map((l) => l.name), draft: p.draft };
  const [checkRes, reviews, files] = await Promise.all([
    gh(`/repos/${repo}/commits/${pr.headSha}/check-runs?per_page=100`),
    gh(`/repos/${repo}/pulls/${prNumber}/reviews?per_page=100`),
    gh(`/repos/${repo}/pulls/${prNumber}/files?per_page=100`),
  ]);
  const comments = await gh(`/repos/${repo}/issues/${prNumber}/comments?per_page=100`);
  const contract = parseContract(pr.body);
  let task = null;
  if (contract.task) {
    try { const t = await gh(`/repos/${repo}/issues/${contract.task}`); task = { state: t.state, labels: t.labels.map((l) => l.name) }; } catch { task = null; }
  }
  // Provenance: bind required CI checks to the real ci.yml run on this head, and compare ci.yml with base.
  const WF = ".github/workflows/ci.yml";
  const runsRes = await gh(`/repos/${repo}/actions/runs?head_sha=${pr.headSha}&per_page=50`);
  const runs = [];
  for (const r of runsRes.workflow_runs.filter((x) => x.path === WF)) {
    const jobs = await gh(`/repos/${repo}/actions/runs/${r.id}/jobs?per_page=50`);
    runs.push({ id: r.id, path: r.path, event: r.event, headSha: r.head_sha, jobs: jobsToCheckRuns(jobs.jobs) });
  }
  const blob = async (ref) => { try { return (await gh(`/repos/${repo}/contents/${WF}?ref=${ref}`)).sha; } catch { return null; } };
  const provenanceFail = checkProvenance({
    required: ["ci-test", "ci-boundaries"],
    checkRuns: checkRes.check_runs.map((c) => ({ id: c.id, name: c.name })),
    runs, workflowPath: WF, headSha: pr.headSha, baseBlob: await blob(pr.baseSha), headBlob: await blob(pr.headSha),
  });
  const result = evaluate({
    provenanceFail,
    pr,
    founder: process.env.PES_FOUNDER_LOGIN ?? "",
    agents: (process.env.PES_AGENT_LOGINS ?? "").split(",").filter(Boolean),
    codexReviewers: (process.env.PES_CODEX_LOGINS ?? "chatgpt-codex-connector[bot]").split(",").filter(Boolean),
    checks: checkRes.check_runs.map((c) => ({ name: c.name, headSha: c.head_sha, conclusion: c.conclusion, app: c.app?.slug ?? "" })),
    reviews: reviews.map((r) => ({ user: r.user.login, state: r.state, commitId: r.commit_id })),
    changedFiles: files.map((f) => f.filename),
    task,
    comments: comments.map((c) => ({ user: c.user.login, body: c.body ?? "", createdAt: c.created_at })),
    unresolvedBlockingThreads: 0, // REST lacks thread resolution; GraphQL reviewThreads needed (S1). Treated as 0 + CHANGES_REQUESTED check.
  });
  console.log(JSON.stringify(result, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFileSync } = await import("node:fs");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## pes-gate ${result.pass ? "PASS" : "FAIL"} @ ${result.headSha}\n\n${result.fail.map((f) => `- ❌ ${f}`).join("\n")}\n${result.notes.map((n) => `- ℹ️ ${n}`).join("\n")}\n`);
  }
  // Post the authoritative "pes-gate" check run on the PR HEAD SHA using the workflow's GITHUB_TOKEN,
  // so the ruleset's expected source is GitHub Actions (design review). The agent App has no checks:write.
  if (process.env.PES_POST_CHECK === "1") {
    // Candidate/base race guard: refuse to certify a head that moved while evaluating.
    const again = await gh(`/repos/${repo}/pulls/${prNumber}`);
    if (again.head.sha !== result.headSha) { console.error("head moved during evaluation; not posting"); process.exit(1); }
    // Post with the dedicated verification App token when configured (PES_VERIFIER_TOKEN), else GITHUB_TOKEN (transitional).
    await ghPost(`/repos/${repo}/check-runs`, {
      name: "pes-gate", head_sha: result.headSha, status: "completed", conclusion: result.pass ? "success" : "failure",
      output: { title: result.pass ? "pes-gate passed" : `pes-gate: ${result.fail.length} blocker(s)`, summary: [...result.fail.map((f) => `- FAIL ${f}`), ...result.notes.map((n) => `- note ${n}`)].join("\n") || "ok" },
    });
  }
  process.exit(result.pass ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
