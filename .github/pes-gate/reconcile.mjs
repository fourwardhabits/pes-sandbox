// Read-only recovery sweep. Reports, never mutates or restarts.
// Finds authorized tasks with no candidate branch/PR and no active run, and duplicate candidates.
async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${path}`);
  return res.json();
}

export function reconcile({ tasks, pulls, runs }) {
  const report = [];
  for (const t of tasks) {
    const prefix = `pes/issue-${t.number}-`;
    const cands = pulls.filter((p) => p.headRef.startsWith(prefix) || p.headRef.startsWith(`claude/issue-${t.number}-`));
    const active = runs.filter((r) => r.issue === t.number && ["queued", "in_progress"].includes(r.status));
    if (t.labels.includes("pes:cancelled")) { if (cands.some((p) => p.state === "open")) report.push({ issue: t.number, finding: "cancelled task has open candidate PR" }); continue; }
    if (!cands.length && !active.length) report.push({ issue: t.number, finding: "authorized task has no candidate and no active run (missed handoff?)" });
    if (cands.filter((p) => p.state === "open").length > 1) report.push({ issue: t.number, finding: "duplicate open candidates" });
    if (active.length > 1) report.push({ issue: t.number, finding: "duplicate active runs" });
  }
  return report;
}

export async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const issues = await gh(`/repos/${repo}/issues?state=open&labels=pes:authorized&per_page=100`);
  const pulls = await gh(`/repos/${repo}/pulls?state=all&per_page=100`);
  const wr = await gh(`/repos/${repo}/actions/workflows/claude.yml/runs?per_page=50`);
  const report = reconcile({
    tasks: issues.filter((i) => !i.pull_request).map((i) => ({ number: i.number, labels: i.labels.map((l) => l.name) })),
    pulls: pulls.map((p) => ({ headRef: p.head.ref, state: p.state })),
    runs: wr.workflow_runs.map((r) => ({ status: r.status, issue: Number((r.display_title.match(/#(\d+)/) ?? [])[1]) })),
  });
  console.log(JSON.stringify(report, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
