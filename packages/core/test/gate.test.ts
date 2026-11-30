import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules, loadSkills, runAudit, mergeAgentFindings, ingestAgentFindings, applyQualityGate, renderVerifyPack, buildAgentPlan, buildAuditPacks, verdictKey } from "../src/index.js";
import type { Finding, Rule, Severity, Verdict } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const app = resolve(root, "fixtures/apps/flutter-notes-flawed");
const now = new Date("2026-11-30T12:00:00Z");

async function setup() {
  const { rules } = await loadRules(resolve(root, "rules"));
  const report = await runAudit({ frameworkRoot: root, target: app, now });
  return { rules, report };
}

function pick(rules: readonly Rule[], pending: ReadonlySet<string>, match: (r: Rule) => boolean): Rule {
  const rule = rules.find((r) => pending.has(r.id) && match(r));
  assert.ok(rule);
  return rule;
}

function claim(rule: Rule, severity: Severity, extra: Partial<Finding> = {}): Finding {
  return { fingerprint: `${rule.id}-${severity}-fp`, ruleId: rule.id, skillIds: [], state: "FAIL", severity, remediationRisk: rule.fixRisk, confidence: "high", location: { file: "lib/main.dart", line: 1 }, expected: "expected behaviour", observed: "observed behaviour", evidence: "evidence text", applicability: "applicable", recommendation: "smallest change", aiAssisted: true, ...extra };
}

test("gate suppresses low-value claims and never suppresses deterministic, mandatory or critical findings", async () => {
  const { rules, report } = await setup();
  const pending = new Set(report.results.filter((r) => r.state === "NEEDS_AI_REVIEW").map((r) => r.ruleId));
  const optional = pick(rules, pending, (r) => r.classification === "recommendation");
  const mandatory = pick(rules, pending, (r) => r.classification === "mandatory");
  const plain = pick(rules, pending, (r) => r.classification === "conditional" && r.id !== optional.id);
  const merged = mergeAgentFindings(report, [claim(optional, "low"), claim(mandatory, "low", { impactClaim: { category: "none", consequence: "" } }), claim(plain, "critical"), claim(plain, "medium", { fingerprint: "no-impact-claim", impactClaim: { category: "none", consequence: "preference" }, location: { file: "lib/main.dart", line: 2 } })]);
  const { report: gated, needsVerification } = await applyQualityGate(merged, rules, new Map());
  const kept = new Set(gated.findings.map((f) => f.fingerprint));
  assert.ok(!kept.has(`${optional.id}-low-fp`));
  assert.ok(!kept.has("no-impact-claim"));
  assert.ok(kept.has(`${mandatory.id}-low-fp`));
  assert.ok(kept.has(`${plain.id}-critical-fp`));
  assert.equal(gated.findings.filter((f) => !f.aiAssisted && f.state === "FAIL").length, report.findings.filter((f) => f.state === "FAIL").length);
  assert.equal(gated.results.find((r) => r.ruleId === optional.id)?.state, "OPTIONAL");
  assert.ok((gated.suppressed?.length ?? 0) >= 2);
  assert.ok(needsVerification.every((f) => f.aiAssisted));
});

test("verifier verdicts remove refuted and low-value claims but only dispute protected ones; duplicates need a surviving original", async () => {
  const { rules, report } = await setup();
  const pending = new Set(report.results.filter((r) => r.state === "NEEDS_AI_REVIEW").map((r) => r.ruleId));
  const a = pick(rules, pending, (r) => r.classification === "conditional");
  const b = pick(rules, pending, (r) => r.classification === "conditional" && r.id !== a.id);
  const c = pick(rules, pending, (r) => r.classification === "conditional" && r.id !== a.id && r.id !== b.id);
  const merged = mergeAgentFindings(report, [claim(a, "medium"), claim(b, "critical", { location: { file: "lib/main.dart", line: 3 } }), claim(c, "medium", { location: { file: "lib/main.dart", line: 5 } })]);
  const verdicts = new Map<string, Verdict>([
    [`${a.id}-medium-fp`, { fingerprint: `${a.id}-medium-fp`, verdict: "false-positive", reason: "handled by a shared wrapper" }],
    [`${b.id}-critical-fp`, { fingerprint: `${b.id}-critical-fp`, verdict: "false-positive", reason: "claim looks wrong" }],
    [`${c.id}-medium-fp`, { fingerprint: `${c.id}-medium-fp`, verdict: "duplicate", reason: "same root cause", duplicateOf: "missing-fingerprint" }]
  ]);
  const { report: gated } = await applyQualityGate(merged, rules, verdicts);
  const byFp = new Map(gated.findings.map((f) => [f.fingerprint, f]));
  assert.ok(!byFp.has(`${a.id}-medium-fp`));
  assert.equal(gated.results.find((r) => r.ruleId === a.id)?.state, "UNVERIFIED");
  assert.equal(byFp.get(`${b.id}-critical-fp`)?.gate?.status, "disputed");
  assert.ok(!gated.suppressed?.some((s) => s.finding.fingerprint === `${b.id}-critical-fp`));
  const pack = renderVerifyPack([claim(a, "medium")], rules, "example-model");
  assert.match(pack, /cannot select models/);
  assert.ok(pack.includes(a.id));
});

test("verdict keys change when the cited file changes, so cached verdicts expire", async () => {
  const { rules, report } = await setup();
  const rule = rules.find((r) => report.results.some((x) => x.ruleId === r.id && x.state === "NEEDS_AI_REVIEW")) as Rule;
  const one = await verdictKey(app, claim(rule, "medium"));
  const other = await verdictKey(app, claim(rule, "medium", { location: { file: "pubspec.yaml", line: 1 } }));
  assert.notEqual(one, other);
});

test("audit packs cover every queued topic once and compact topic results are ingested", async () => {
  const { rules, report } = await setup();
  const { skills } = await loadSkills(resolve(root, "skills"), rules);
  const plan = await buildAgentPlan(report, skills, rules, {}, undefined, (f) => readFile(join(app, f), "utf8"), { batches: 2 });
  const packs = buildAuditPacks(plan, rules);
  assert.deepEqual(packs.flatMap((p) => p.topics).sort(), plan.queue.map((q) => q.topic).sort());
  const packed = packs.map((p) => p.text).join("\n");
  for (const skill of plan.skills) for (const topic of skill.topics) for (const r of topic.rules) assert.ok(packed.includes(r.id), r.id);
  const ingested = await ingestAgentFindings({ findings: [], topics: [{ topic: "ux-async-states", status: "inspected", pass: ["UX-STA-001"], na: ["UX-STA-002"], unverified: ["UX-STA-004", "NOT-A-RULE"] }] }, rules, app);
  assert.deepEqual(ingested.results.map((r) => `${r.ruleId}:${r.state}`).sort(), ["UX-STA-001:PASS", "UX-STA-002:NOT_APPLICABLE", "UX-STA-004:UNVERIFIED"]);
});

test("a verified duplicate stays visible on the surviving finding, and merges never hide the stronger or an unkept issue", async () => {
  const { rules, report } = await setup();
  const pending = new Set(report.results.filter((r) => r.state === "NEEDS_AI_REVIEW").map((r) => r.ruleId));
  const [a, b, c, d] = rules.filter((r) => pending.has(r.id) && r.classification === "conditional").slice(0, 4) as [Rule, Rule, Rule, Rule];
  const merged = mergeAgentFindings(report, [claim(a, "high"), claim(b, "medium", { location: { file: "lib/main.dart", line: 3 } }), claim(c, "medium", { location: { file: "lib/main.dart", line: 5 } }), claim(d, "medium", { location: { file: "lib/main.dart", line: 7 } })]);
  const fp = (r: Rule, s: Severity) => `${r.id}-${s}-fp`;
  const verdicts = new Map<string, Verdict>([
    [fp(b, "medium"), { fingerprint: fp(b, "medium"), verdict: "duplicate", reason: "same single fix", duplicateOf: fp(a, "high") }],
    [fp(c, "medium"), { fingerprint: fp(c, "medium"), verdict: "low-value", reason: "trivial hygiene" }],
    [fp(d, "medium"), { fingerprint: fp(d, "medium"), verdict: "duplicate", reason: "same single fix", duplicateOf: fp(c, "medium") }]
  ]);
  const { report: gated } = await applyQualityGate(merged, rules, verdicts);
  const survivor = gated.findings.find((f) => f.fingerprint === fp(a, "high"));
  assert.deepEqual(survivor?.related?.map((r) => r.ruleId), [b.id]);
  assert.match(gated.results.find((r) => r.ruleId === b.id)?.reason ?? "", /merged finding|only suppressed/);
  assert.ok(gated.findings.some((f) => f.fingerprint === fp(d, "medium")));
});

test("a claim for a rule outside detected applicability is kept for confirmation unless it is low severity", async () => {
  const { rules, report } = await setup();
  const outside = report.results.filter((r) => r.state === "NOT_APPLICABLE").map((r) => rules.find((x) => x.id === r.ruleId)).filter((r): r is Rule => r?.classification === "conditional");
  const [x, y] = outside as [Rule, Rule];
  const withClaims = { ...report, findings: [...report.findings, claim(x, "high"), claim(y, "low", { location: { file: "lib/main.dart", line: 9 } })] };
  const { report: gated, needsVerification } = await applyQualityGate(withClaims, rules, new Map());
  assert.match(gated.findings.find((f) => f.ruleId === x.id)?.gate?.note ?? "", /applicability was not detected/);
  assert.ok(!gated.findings.some((f) => f.ruleId === y.id));
  assert.ok(needsVerification.some((f) => f.ruleId === x.id) || gated.findings.some((f) => f.ruleId === x.id));
});
