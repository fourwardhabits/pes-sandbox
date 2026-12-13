import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProvenance, jobsToCheckRuns } from "../../.github/pes-gate/gate.mjs";

const base = {
  required: ["ci-test", "ci-boundaries"],
  workflowPath: ".github/workflows/ci.yml",
  headSha: "h1",
  baseBlob: "b",
  headBlob: "b",
  checkRuns: [{ id: 1, name: "ci-test" }, { id: 2, name: "ci-boundaries" }],
  runs: [{ id: 9, path: ".github/workflows/ci.yml", event: "pull_request", headSha: "h1", jobs: [{ name: "ci-test", checkRunId: 1 }, { name: "ci-boundaries", checkRunId: 2 }] }],
};

test("genuine CI runs pass", () => assert.deepEqual(checkProvenance(base), []));

test("a spoofed check run not tied to ci.yml fails", () => {
  const f = checkProvenance({ ...base, checkRuns: [...base.checkRuns, { id: 77, name: "ci-test" }] });
  assert.equal(f.length, 1);
  assert.match(f[0], /ci-test.*possible spoof/);
});

test("a run for another head or event is not accepted", () => {
  const runs = [{ ...base.runs[0], headSha: "other" }];
  assert.ok(checkProvenance({ ...base, runs }).length >= 2);
  assert.ok(checkProvenance({ ...base, runs: [{ ...base.runs[0], event: "push" }] }).length >= 2);
});

test("ci.yml changed by the candidate fails", () => {
  assert.match(checkProvenance({ ...base, headBlob: "c" }).join(), /differs from base/);
});

test("missing blob fails closed", () => {
  assert.match(checkProvenance({ ...base, baseBlob: null }).join(), /cannot compare/);
});

test("jobs map to check runs via check_run_url, not job id", () => {
  const jobs = [
    { name: "ci-test", id: 501, check_run_url: "https://api.github.com/repos/o/r/check-runs/9001" },
    { name: "ci-boundaries", id: 502, check_run_url: "https://api.github.com/repos/o/r/check-runs/9002" },
    { name: "no-url", id: 503 },
  ];
  assert.deepEqual(jobsToCheckRuns(jobs), [{ name: "ci-test", checkRunId: 9001 }, { name: "ci-boundaries", checkRunId: 9002 }]);
});

test("API-to-provenance mapping with distinct job and check-run IDs", () => {
  const apiJobs = [
    { name: "ci-test", id: 501, check_run_url: "https://api.github.com/repos/o/r/check-runs/9001" },
    { name: "ci-boundaries", id: 502, check_run_url: "https://api.github.com/repos/o/r/check-runs/9002" },
  ];
  const p = {
    ...base,
    checkRuns: [{ id: 9001, name: "ci-test" }, { id: 9002, name: "ci-boundaries" }],
    runs: [{ ...base.runs[0], jobs: jobsToCheckRuns(apiJobs) }],
  };
  assert.deepEqual(checkProvenance(p), []);
  // The old job-id mapping would have rejected the genuine checks:
  const wrong = { ...p, runs: [{ ...base.runs[0], jobs: apiJobs.map((j) => ({ name: j.name, checkRunId: j.id })) }] };
  assert.equal(checkProvenance(wrong).length, 2);
});
