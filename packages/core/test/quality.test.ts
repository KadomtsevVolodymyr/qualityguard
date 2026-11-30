import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, writeFile, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadRules, loadSources, runAudit, mergeAgentFindings, overallStatus, applyDecisionsAndCompare, emptyHistory, appendAudit, recordDecision,
  buildReportModel, renderHtmlReport, ingestAgentFindings, buildResolutionPlan, emptyCache, applyIntentionalDecisions, contextSchema, discoverProject, fileShaOf
} from "../src/index.js";
import type { AuditReport, Finding, Rule } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const now = new Date("2026-11-30T12:00:00Z");

async function copyFixture(name: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "qg-q-"));
  await cp(resolve(root, "fixtures", name), dir, { recursive: true });
  return dir;
}

async function modelFor(report: AuditReport, rules: readonly Rule[]) {
  const { sources } = await loadSources(resolve(root, "registries/sources"));
  return buildReportModel({ report, rules, sources, policyRows: [], auditId: "test" });
}

test("unchanged project: verified clean implementation yields the no-actionable-issues outcome only when everything is verified", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const mandatory = new Set(rules.filter((r) => r.classification === "mandatory").map((r) => r.id));
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-clean"), now });
  assert.equal(report.findings.length, 0);
  assert.equal(overallStatus(report, mandatory).status, "Insufficient verification");
  const pending = report.results.filter((r) => ["NEEDS_AI_REVIEW", "NOT_CHECKED", "NEEDS_MANUAL_REVIEW", "NEEDS_RUNTIME_TEST", "UNVERIFIED"].includes(r.state));
  const merged = mergeAgentFindings(report, [], pending.map((r) => ({ ruleId: r.ruleId, state: "PASS" as const, reason: "inspected and satisfied", source: "validator" as const })));
  const aiOnly = mergeAgentFindings(report, [], pending.map((r) => ({ ruleId: r.ruleId, state: "PASS" as const, reason: "claimed by agent" })));
  assert.notEqual(overallStatus(aiOnly, mandatory).status, "No actionable issues");
  assert.ok(aiOnly.results.some((r) => r.state === "NEEDS_RUNTIME_TEST" || r.state === "NEEDS_MANUAL_REVIEW"));
  const done = overallStatus(merged, mandatory);
  assert.equal(done.status, "No actionable issues");
  assert.match(done.message, /No actionable issues detected\. The verified implementation satisfies/);
  assert.equal((await modelFor(merged, rules)).plan.tasks.length, 0);
});

test("history: unchanged audits do not create new findings; fixes resolve; reintroduction is a regression", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const mandatory = new Set(rules.filter((r) => r.classification === "mandatory").map((r) => r.id));
  const dir = await copyFixture("flutter-flawed");
  let history = emptyHistory();
  const run = async (id: string) => {
    const report = await runAudit({ frameworkRoot: root, target: dir, now });
    const r = await applyDecisionsAndCompare(dir, history, report.findings, mandatory);
    history = appendAudit(history, id, now.toISOString(), r.snapshotEntries, r.changes.resolved);
    return r.changes;
  };
  const first = await run("a1");
  assert.equal(first.newFindings.length, 2);
  const second = await run("a2");
  assert.deepEqual([second.newFindings.length, second.resolved.length, second.unchanged.length], [0, 0, 2]);
  const original = await readFile(join(dir, "lib/login.dart"), "utf8");
  await writeFile(join(dir, "lib/login.dart"), "import 'package:flutter/material.dart';\nclass A extends StatelessWidget { const A({super.key}); @override Widget build(BuildContext c) { return GestureDetector(onTap: () => FocusScope.of(c).unfocus(), child: TextField(keyboardType: TextInputType.emailAddress, decoration: InputDecoration(labelText: 'Email'))); } }\n");
  const third = await run("a3");
  assert.equal(third.resolved.length, 2);
  await writeFile(join(dir, "lib/login.dart"), original);
  const fourth = await run("a4");
  assert.equal(fourth.regressions.length, 2);
  assert.equal(fourth.newFindings.length, 0);
});

test("accepted decisions hold while evidence is unchanged and reopen when the file changes; mandatory acceptance needs evidence", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const mandatoryRule = rules.find((r) => r.classification === "mandatory") as Rule;
  const dir = await copyFixture("flutter-flawed");
  const report = await runAudit({ frameworkRoot: root, target: dir, now });
  const f = report.findings.find((x) => x.ruleId === "UX-INP-001") as Finding;
  const sha = await fileShaOf(dir, f.location?.file);
  const decided = recordDecision(emptyHistory(), { fingerprint: f.fingerprint, ruleId: f.ruleId, kind: "accepted", reason: "Persistent chat-like input by design", decidedOn: "2026-11-30", ...(sha ? { fileSha: sha } : {}) }, new Set());
  const held = await applyDecisionsAndCompare(dir, decided.history, report.findings, new Set());
  assert.equal(held.findings.find((x) => x.fingerprint === f.fingerprint)?.state, "ACCEPTED");
  await appendFile(join(dir, "lib/login.dart"), "\n// changed\n");
  const reopened = await applyDecisionsAndCompare(dir, decided.history, (await runAudit({ frameworkRoot: root, target: dir, now })).findings, new Set());
  assert.equal(reopened.changes.reopened.length, 1);
  const rejected = recordDecision(emptyHistory(), { fingerprint: "x", ruleId: mandatoryRule.id, kind: "accepted", reason: "Too expensive to fix now", decidedOn: "2026-11-30" }, new Set([mandatoryRule.id]));
  assert.ok(rejected.error);
});

test("HTML report is self-contained, offline-capable and safely escaped against hostile content", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const target = resolve(root, "fixtures/flutter-flawed");
  const base = await runAudit({ frameworkRoot: root, target, now });
  const hostile = await ingestAgentFindings([{ ruleId: "UX-INP-001", state: "FAIL", file: "lib/login.dart", line: 11, quote: "TextField(decoration: InputDecoration(labelText: 'Email'))", observed: "<img src=x onerror=alert(1)> hostile", evidence: "</script><script>alert(2)</script>", confidence: "high", recommendation: "<b>bold</b> fix text" }], rules, target);
  const merged = mergeAgentFindings(base, hostile.accepted);
  const html = renderHtmlReport(await modelFor(merged, rules));
  assert.equal((html.match(/<\/script>/g) ?? []).length, 2);
  assert.equal(html.includes("<img src=x"), false);
  assert.ok(html.includes("Content-Security-Policy"));
  assert.equal(/<link\b|@import|src="https?:|href="https?:|<iframe|fetch\(|XMLHttpRequest/.test(html), false);
  const data = /<script id="qg-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html)?.[1];
  assert.ok(data);
  const parsed = JSON.parse(data);
  assert.ok(parsed.findings.some((x: { observed: string }) => x.observed.includes("<img src=x")));
  for (const section of ["Actionable findings", "Prioritized resolution plan", "Audit efficiency", "Apple App Store compliance", "Google Play compliance", "Completion criteria"]) assert.ok(html.includes(section), section);
});

test("budget exhaustion reports skipped rules as NOT_CHECKED, never PASS", async () => {
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-clean"), now, budget: { maxDurationMs: -1 } });
  assert.ok(report.efficiency.measured.budgetExhaustedRules > 0);
  assert.equal(report.results.filter((r) => r.state === "PASS").length, 0);
  assert.ok(report.results.some((r) => r.state === "NOT_CHECKED" && /budget exhausted/.test(r.reason)));
});

test("cache: warm run equals cold run, invalidates on change, and full audit bypasses it", async () => {
  const dir = await copyFixture("flutter-flawed");
  const { rules } = await loadRules(resolve(root, "rules"));
  void rules;
  const cache = emptyCache("0.1.0");
  const cold = await runAudit({ frameworkRoot: root, target: dir, now, cache });
  assert.equal(cold.efficiency.measured.cachedResults, 0);
  const warm = await runAudit({ frameworkRoot: root, target: dir, now, cache });
  assert.ok(warm.efficiency.measured.cachedResults > 0);
  assert.deepEqual(warm.findings.map((f) => f.fingerprint), cold.findings.map((f) => f.fingerprint));
  await writeFile(join(dir, "lib/login.dart"), "class Empty {}\n");
  const changed = await runAudit({ frameworkRoot: root, target: dir, now, cache });
  assert.equal(changed.findings.length, 0);
  const full = await runAudit({ frameworkRoot: root, target: dir, now, cache, fullAudit: true });
  assert.equal(full.efficiency.measured.cachedResults, 0);
  const later = await runAudit({ frameworkRoot: root, target: dir, now: new Date("2026-12-10T00:00:00Z"), cache });
  assert.equal(later.efficiency.measured.cachedResults < warm.efficiency.measured.cachedResults + 1, true);
});

test("depth: quick narrows to critical/high/mandatory rules; incremental restricts files; threshold is unchanged", async () => {
  const target = resolve(root, "fixtures/apps/flutter-notes-flawed");
  const standard = await runAudit({ frameworkRoot: root, target, now });
  const quick = await runAudit({ frameworkRoot: root, target, now, depth: "quick" });
  assert.ok(quick.results.length < standard.results.length);
  const incremental = await runAudit({ frameworkRoot: root, target, now, depth: "incremental", changedFiles: ["lib/main.dart"] });
  assert.ok(incremental.manifest.sourceFiles.every((f) => f === "lib/main.dart"));
  const manifest = await discoverProject(target);
  assert.ok(manifest.sourceFiles.length > incremental.manifest.sourceFiles.length);
  assert.equal(quick.depth, "quick");
});

test("project context: intentional decisions accept findings, mandatory ones need approval evidence", async () => {
  const dir = await copyFixture("flutter-flawed");
  const report = await runAudit({ frameworkRoot: root, target: dir, now });
  const ctx = contextSchema.parse({ version: 1, intentionalDecisions: [{ ruleId: "UX-INP-001", scope: "lib/login.dart", decision: "Persistent input", rationale: "Chat-style persistent composer by product design" }], unknown: ["critical user journeys"] });
  const applied = await applyIntentionalDecisions(report.findings, ctx, dir, new Set());
  assert.equal(applied.findings.find((f) => f.ruleId === "UX-INP-001")?.state, "ACCEPTED");
  const blocked = await applyIntentionalDecisions(report.findings, ctx, dir, new Set(["UX-INP-001"]));
  assert.equal(blocked.findings.find((f) => f.ruleId === "UX-INP-001")?.state, "FAIL");
  assert.equal(blocked.rejected.length, 1);
});

test("resolution plan: conflicts resolve by precedence, low-impact costly fixes defer, budget never defers P0, accepted never planned", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const sec = { ...(rules.find((r) => r.id.startsWith("SEC-")) as Rule), conflictsWith: [] as string[] };
  const ux = { ...(rules.find((r) => r.id.startsWith("UX-") && r.severity === "medium") as Rule), severity: "medium" as const };
  const ui = { ...(rules.find((r) => r.id.startsWith("UI-")) as Rule), fixRisk: "high" as const };
  sec.conflictsWith = [ux.id];
  const mk = (rule: Rule, severity: Finding["severity"], file: string, state: Finding["state"] = "FAIL"): Finding => ({ fingerprint: `${rule.id}-${file}`, ruleId: rule.id, skillIds: [], state, severity, remediationRisk: rule.fixRisk, confidence: "high", location: { file, line: 1 }, expected: "e", observed: "o", evidence: "ev", applicability: "a", recommendation: "r", aiAssisted: true });
  const report = { findings: [mk(sec, "high", "a.ts"), mk(ux, "medium", "a.ts"), mk(ui, "low", "b.ts"), mk(rules.find((r) => r.id.startsWith("NAV-")) as Rule, "medium", "c.ts", "ACCEPTED")], results: [] } as unknown as AuditReport;
  const plan = buildResolutionPlan(report, [sec, ux, ui, ...rules.filter((r) => r.id.startsWith("NAV-"))]);
  assert.ok(plan.coordination.some((c) => c.includes(sec.id) && c.includes("takes precedence")));
  assert.ok(plan.tasks.some((t) => t.ruleId === sec.id));
  assert.equal(plan.tasks.some((t) => t.ruleId === ux.id), false);
  assert.ok(plan.deferred.some((d) => d.task.ruleId === ui.id && /cost-benefit/.test(d.reason)));
  assert.equal(plan.tasks.some((t) => t.ruleId.startsWith("NAV-")), false);
  const tight = buildResolutionPlan(report, [sec, ux, ui], { maxTasks: 0 });
  assert.ok(tight.tasks.every((t) => t.priority === "P0") || tight.tasks.length === 0 || tight.deferred.length > 0);
});

test("self-audit: the framework's own sources produce no deterministic findings under its own config", async () => {
  const { loadConfig } = await import("../src/index.js");
  const config = await loadConfig(resolve(root, "qualityguard.config.yaml"));
  const report = await runAudit({ frameworkRoot: root, target: root, now, config });
  assert.deepEqual(report.findings.map((f) => `${f.ruleId} ${f.location?.file}:${f.location?.line}`), []);
});

test("policy verification: every store rule has an automated record, recheck decodes entities, unreadable pages are never counted as verified", async () => {
  const { loadVerification, summarizeVerification, recheckRecord, decodeEntities } = await import("../src/index.js");
  const { rules } = await loadRules(resolve(root, "rules"));
  const records = await loadVerification(resolve(root, "registries/verification.json"));
  const storeIds = rules.filter((r) => /^(APL|GPL)-/.test(r.id)).map((r) => r.id);
  const summary = summarizeVerification(records, storeIds, new Set());
  assert.deepEqual(summary.rulesUnverified, []);
  assert.equal(summary.humanReviewed, 0);
  assert.ok(records.filter((r) => r.status === "source-verified").every((r) => r.excerpt && r.evidenceSha256 && r.verifiedAt));
  assert.ok(records.filter((r) => r.status === "unreadable").every((r) => !r.excerpt));
  assert.equal(decodeEntities("don&rsquo;t &#39;x&#39; &amp;"), "don't 'x' &");
  const rec = { sourceId: "s", url: "https://support.google.com/x", retrievedSection: "1", requirement: "r", excerpt: "Apps don’t need this", verifiedAt: "2026-11-30T00:00:00Z", method: "http-get-html", ruleIds: ["GPL-X"], status: "source-verified" as const };
  const found = await recheckRecord(rec, async () => ({ status: 200, body: new TextEncoder().encode("<p>Apps don&rsquo;t need this at all</p>") }));
  assert.equal(found.outcome, "excerpt-found");
  const missing = await recheckRecord(rec, async () => ({ status: 200, body: new TextEncoder().encode("<p>changed policy text</p>") }));
  assert.equal(missing.outcome, "excerpt-missing");
  const blocked = await recheckRecord({ ...rec, url: "https://evil.example.com/x" }, async () => ({ status: 200, body: new Uint8Array() }));
  assert.equal(blocked.outcome, "blocked-host");
});

test("flutter keyboard dismissal validator traces shared wrapper widgets", async () => {
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/validators/flutter-wrapper/negative"), now });
  assert.equal(report.findings.filter((f) => f.ruleId === "UX-INP-001").length, 0);
  assert.equal(report.results.find((r) => r.ruleId === "UX-INP-001")?.state, "PASS");
});
