import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, writeFile, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { advanceRun, loadRules, type RunMode, type RunOptions, type RunStep, type Finding } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const cliPath = resolve(root, "apps/cli/dist/src/main.js");
const fixture = resolve(root, "fixtures/apps/flutter-notes-flawed");

async function workspace() {
  const dir = await mkdtemp(join(tmpdir(), "qg-run-"));
  const target = join(dir, "app");
  await cp(fixture, target, { recursive: true });
  const { rules } = await loadRules(resolve(root, "rules"));
  const reports = join(dir, "reports");
  const step = (mode: RunMode, extra: Partial<Pick<RunOptions, "force" | "verifier" | "config" | "now" | "maxAgeDays" | "rules">> = {}): Promise<RunStep> =>
    advanceRun({
      frameworkRoot: root,
      target,
      mode,
      rules,
      frameworkVersion: "test",
      runDir: join(dir, "runs", mode),
      ...extra,
      cli: (args) =>
        new Promise((done, fail) => {
          execFile(process.execPath, [cliPath, ...args, "--reports-dir", reports], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }, (error, stdout, stderr) => (error && !stdout && !stderr ? fail(error) : done({ stdout, stderr })));
        })
    });
  return { dir, target, rules, step };
}

async function answerAll(step: RunStep, findingsByTask: Record<string, unknown[]> = {}) {
  for (const t of step.tasks ?? []) await writeFile(t.output, JSON.stringify({ findings: findingsByTask[t.id] ?? [], topics: [] }));
}

test("security and release modes use complete rule references, ux uses compact packs, full mixes both", async () => {
  const { step } = await workspace();
  const security = await step("security");
  assert.equal(security.status, "needs-agent-work");
  assert.ok(security.tasks && security.tasks.length > 0 && security.tasks.every((t) => t.id.startsWith("full-")));
  const brief = await readFile(security.tasks?.[0]?.brief ?? "", "utf8");
  assert.match(brief, /rules-[a-z-]+\.md/);
  const ux = await step("ux");
  assert.ok(ux.tasks && ux.tasks.every((t) => t.id.startsWith("compact-")));
  const full = await step("full");
  assert.equal(full.strategy, "mixed");
  assert.ok(full.tasks?.some((t) => t.id.startsWith("compact-")));
});

test("one repeated command drives audit, verification, report and churn protection", async () => {
  const { target, step } = await workspace();
  const first = await step("full");
  assert.equal(first.phase, "audit");
  const candidate = {
    ruleId: "UX-INP-001",
    state: "FAIL",
    file: "lib/notes/note_editor_screen.dart",
    line: 62,
    quote: "TextField(",
    observed: "The title field has no accessible label or hint.",
    evidence: "Searched the widget tree and shared input wrappers; this field is built directly.",
    confidence: "medium",
    recommendation: "Add a label to the field.",
    impact: { category: "user", consequence: "Users cannot tell what the field is for." }
  };
  await answerAll(first, { [first.tasks?.[0]?.id ?? ""]: [candidate] });
  const second = await step("full");
  assert.equal(second.phase, "verify");
  assert.equal(second.tasks?.[0]?.candidates, 1);
  const pack = await readFile(second.tasks?.[0]?.brief ?? "", "utf8");
  const fingerprint = /^- ([0-9a-f]{8,}) UX-INP-001/m.exec(pack)?.[1];
  assert.ok(fingerprint, "verify pack lists the candidate fingerprint");
  await writeFile(second.tasks?.[0]?.output ?? "", JSON.stringify([{ fingerprint, verdict: "actionable", reason: "The field is unlabeled and users cannot identify it." }]));
  const done = await step("full");
  assert.equal(done.phase, "done");
  assert.ok(done.summary);
  const html = await readFile(done.summary?.reportPath ?? "", "utf8");
  assert.match(html, /<html/i);
  assert.match(html.trim(), /<\/html>$/i);
  assert.ok((done.summary?.coverage.verifiedByStrongerModel ?? 0) >= 1);
  assert.ok(done.summary?.userMessage.includes(done.summary.reportPath));
  const again = await step("full");
  assert.equal(again.status, "unchanged");
  await appendFile(resolve(target, "lib/main.dart"), "\nvoid extra() {}\n");
  const afterChange = await step("full");
  assert.equal(afterChange.status, "needs-agent-work");
});

test("without a stronger verifier the candidate stays out of the confirmed counts and the limit is reported", async () => {
  const { step } = await workspace();
  const first = await step("full");
  const candidate: Partial<Finding> & Record<string, unknown> = {
    ruleId: "UX-INP-001",
    state: "FAIL",
    file: "lib/notes/note_editor_screen.dart",
    line: 62,
    quote: "TextField(",
    observed: "The title field has no accessible label or hint.",
    evidence: "Searched the widget tree and shared input wrappers; this field is built directly.",
    confidence: "medium",
    recommendation: "Add a label to the field.",
    impact: { category: "user", consequence: "Users cannot tell what the field is for." }
  };
  await answerAll(first, { [first.tasks?.[0]?.id ?? ""]: [candidate] });
  const done = await step("full", { verifier: { kind: "unavailable", reason: "no stronger model available in this test" } });
  assert.equal(done.phase, "done");
  assert.equal(done.summary?.limitedVerification, true);
  assert.ok((done.summary?.unverifiedCandidates ?? 0) >= 1);
  assert.equal(done.summary?.verificationComplete, false);
  assert.equal(done.summary?.complete, false);
  assert.ok(done.summary?.limitations.some((l) => /verification scope incomplete/.test(l) && /no stronger model available/.test(l)));
});

const candidate = {
  ruleId: "UX-INP-001",
  state: "FAIL",
  file: "lib/notes/note_editor_screen.dart",
  line: 62,
  quote: "TextField(",
  observed: "The title field has no accessible label or hint.",
  evidence: "Searched the widget tree and shared input wrappers; this field is built directly.",
  confidence: "medium",
  recommendation: "Add a label to the field.",
  impact: { category: "user", consequence: "Users cannot tell what the field is for." }
};

async function auditToVerify(step: Awaited<ReturnType<typeof workspace>>["step"]) {
  const first = await step("full");
  await answerAll(first, { [first.tasks?.[0]?.id ?? ""]: [candidate] });
  return step("full");
}

async function verifyAll(verify: RunStep) {
  const pack = await readFile(verify.tasks?.[0]?.brief ?? "", "utf8");
  const verdicts = [...pack.matchAll(/^- ([0-9a-f]{8,}) UX-INP-001/gm)].map((m) => ({ fingerprint: m[1], verdict: "actionable", reason: "The field is unlabeled and users cannot identify it." }));
  await writeFile(verify.tasks?.[0]?.output ?? "", JSON.stringify(verdicts));
}

test("verifier integrity: the run never finalizes silently without verification, an unavailable verifier leaves the scope incomplete and a later run finishes it", async () => {
  const { step } = await workspace();
  const verify = await auditToVerify(step);
  assert.equal(verify.phase, "verify");
  const again = await step("full");
  assert.equal(again.phase, "verify");
  const incomplete = await step("full", { verifier: { kind: "unavailable", reason: "no subagent and no stronger model" } });
  assert.equal(incomplete.phase, "done");
  assert.equal(incomplete.summary?.complete, false);
  assert.ok((incomplete.summary?.unverifiedCandidates ?? 0) >= 1);
  const resumed = await step("full");
  assert.equal(resumed.phase, "verify");
  assert.equal(resumed.reuse?.action, "resume");
  await verifyAll(resumed);
  const finished = await step("full");
  assert.equal(finished.phase, "done");
  assert.equal(finished.summary?.complete, true);
  assert.equal(finished.summary?.verificationComplete, true);
  assert.equal(finished.summary?.unverifiedCandidates, 0);
});

test("verifier integrity: skipping verification is recorded as a user authorization and never counts as complete", async () => {
  const { step } = await workspace();
  await auditToVerify(step);
  const skipped = await step("full", { verifier: { kind: "user-skipped", authorization: "user said: skip verification for this run" } });
  assert.equal(skipped.phase, "done");
  assert.equal(skipped.summary?.complete, false);
  assert.ok(skipped.summary?.limitations.some((l) => /explicit user authorization/.test(l) && /skip verification for this run/.test(l)));
});

async function completeRun(step: Awaited<ReturnType<typeof workspace>>["step"], options: Parameters<Awaited<ReturnType<typeof workspace>>["step"]>[1] = {}) {
  const verify = await auditToVerify((mode) => step(mode, options));
  await verifyAll(verify);
  const done = await step("full", options);
  assert.equal(done.summary?.complete, true);
  return done;
}

test("audit freshness: unchanged inputs reuse the result and force-audit reruns everything", async () => {
  const { step } = await workspace();
  await completeRun(step);
  const same = await step("full");
  assert.equal(same.status, "unchanged");
  const forced = await step("full", { force: true });
  assert.equal(forced.status, "needs-agent-work");
  assert.equal(forced.reuse?.action, "restart");
  assert.deepEqual(forced.reuse?.reasons, ["force-audit"]);
});

test("audit freshness: rules, configuration and project context changes restart the audit", async () => {
  const { target, rules, step } = await workspace();
  await completeRun(step);
  const rulesChanged = await step("full", { rules: rules.slice(1) });
  assert.equal(rulesChanged.reuse?.action, "restart");
  assert.ok(rulesChanged.reuse?.reasons.includes("rules changed"));
  const configChanged = await step("full", { config: { audit: { excludeRules: ["X-1"] } } });
  assert.ok(configChanged.reuse?.reasons.includes("config changed"));
  await writeFile(resolve(target, "project-context.yaml"), "version: 1\n");
  const contextChanged = await step("full", { config: { audit: { excludeRules: ["X-1"] } } });
  assert.ok(contextChanged.reuse?.reasons.includes("context changed"));
});

test("audit freshness: dependency, policy-evidence and age changes refresh checks and reuse the agent work", async () => {
  const { target, step } = await workspace();
  const done = await completeRun(step);
  const findingsBefore = (await readFile(join(done.runDir, "state.json"), "utf8")).length;
  assert.ok(findingsBefore > 0);
  await appendFile(resolve(target, "pubspec.lock"), "packages:\n");
  const refreshed = await step("full");
  assert.equal(refreshed.reuse?.action, "refresh");
  assert.deepEqual(refreshed.reuse?.reasons, ["dependencies changed"]);
  assert.notEqual(refreshed.status, "unchanged");
  assert.ok(refreshed.phase === "done" || refreshed.phase === "verify");
  assert.ok(!refreshed.tasks?.some((t) => t.id !== "verify"));
  const later = new Date(Date.now() + 8 * 86400000);
  const verify = refreshed.phase === "verify" ? refreshed : undefined;
  if (verify) await verifyAll(verify);
  await step("full");
  const aged = await step("full", { now: later });
  assert.equal(aged.reuse?.action, "refresh");
  assert.ok(aged.reuse?.reasons.some((r) => /older than 7 days/.test(r)));
  assert.ok(!aged.tasks?.some((t) => t.id !== "verify"));
});

test("audit freshness: a changed policy registry refreshes without re-auditing the project", async () => {
  const { dir, target, step } = await workspace();
  const fakeRoot = join(dir, "framework");
  await cp(resolve(root, "registries"), join(fakeRoot, "registries"), { recursive: true });
  const { rules } = await loadRules(resolve(root, "rules"));
  const run = (mode: RunMode, force = false) =>
    advanceRun({
      frameworkRoot: fakeRoot,
      target,
      mode,
      rules,
      frameworkVersion: "test",
      runDir: join(dir, "runs-policy", mode),
      force,
      cli: (args) =>
        new Promise((done, fail) => {
          execFile(process.execPath, [cliPath, ...args, "--reports-dir", join(dir, "reports-policy")], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }, (error, stdout, stderr) => (error && !stdout && !stderr ? fail(error) : done({ stdout, stderr })));
        })
    });
  const first = await run("full");
  await answerAll(first, { [first.tasks?.[0]?.id ?? ""]: [candidate] });
  const verify = await run("full");
  await verifyAll(verify);
  const done = await run("full");
  assert.equal(done.summary?.complete, true);
  assert.equal((await run("full")).status, "unchanged");
  await appendFile(join(fakeRoot, "registries", "fingerprints.json"), " ");
  const refreshed = await run("full");
  assert.equal(refreshed.reuse?.action, "refresh");
  assert.deepEqual(refreshed.reuse?.reasons, ["policies changed"]);
  assert.ok(!refreshed.tasks?.some((t) => t.id !== "verify"));
});
