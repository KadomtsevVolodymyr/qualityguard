import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules, loadSkills, runAudit, mergeAgentFindings, ingestAgentFindings, buildCoverageManifest, buildAgentPlan, remainingTopics, capabilityDetectors } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const now = new Date("2026-11-30T12:00:00Z");
const app = resolve(root, "fixtures/apps/flutter-notes-flawed");

async function setup() {
  const { rules } = await loadRules(resolve(root, "rules"));
  const { skills } = await loadSkills(resolve(root, "skills"), rules);
  const report = await runAudit({ frameworkRoot: root, target: app, now });
  const readSource = (f: string) => readFile(join(app, f), "utf8");
  return { rules, skills, report, readSource };
}

test("coverage manifest flags unresolved project signals and clears them when a topic is resolved", async () => {
  const { rules, skills, report, readSource } = await setup();
  const before = await buildCoverageManifest(report, skills, rules, [], readSource);
  assert.ok(before.totals.followUpTopics > 0);
  assert.equal(before.complete, false);
  const topic = before.topics.find((t) => t.needsFollowUp);
  assert.ok(topic);
  const pendingIds = report.results.filter((r) => r.state === "NEEDS_AI_REVIEW").map((r) => r.ruleId);
  const merged = mergeAgentFindings(report, [], pendingIds.map((ruleId) => ({ ruleId, state: "PASS" as const, reason: "inspected and satisfied" })));
  const after = await buildCoverageManifest(merged, skills, rules, [], readSource);
  assert.ok(after.totals.followUpTopics < before.totals.followUpTopics);
  assert.equal(after.topics.find((t) => t.topic === topic.topic)?.unverified, 0);
});

test("a declared skip with a reason is explicit; a claimed inspection without results is flagged", async () => {
  const { rules, skills, report, readSource } = await setup();
  const base = await buildCoverageManifest(report, skills, rules, [], readSource);
  const [a, b] = base.topics.filter((t) => t.needsFollowUp && t.completed === 0);
  assert.ok(a && b);
  const manifest = await buildCoverageManifest(report, skills, rules, [{ topic: a.topic, status: "skipped", reason: "feature absent in this project" }, { topic: b.topic, status: "inspected" }], readSource);
  assert.equal(manifest.topics.find((t) => t.topic === a.topic)?.status, "SKIPPED_DECLARED");
  assert.equal(manifest.topics.find((t) => t.topic === a.topic)?.needsFollowUp, false);
  assert.equal(manifest.topics.find((t) => t.topic === b.topic)?.status, "CLAIMED_WITHOUT_EVIDENCE");
  assert.ok(manifest.topics.find((t) => t.topic === b.topic)?.needsFollowUp);
});

test("follow-up plan lists only topics that still have unresolved signals and splits them into batches", async () => {
  const { rules, skills, report, readSource } = await setup();
  const manifest = await buildCoverageManifest(report, skills, rules, [], readSource);
  const only = remainingTopics(manifest);
  const plan = await buildAgentPlan(report, skills, rules, {}, undefined, readSource, { onlyTopics: only, batches: 3 });
  assert.ok(plan.queue.length > 0);
  assert.ok(plan.queue.every((q) => only.has(q.topic)));
  assert.deepEqual([...new Set(plan.queue.map((q) => q.batch))].sort(), [0, 1, 2]);
  assert.ok(plan.queue[0]?.mustInspect);
});

test("agent output with note instead of reason and topic declarations is ingested; invalid declarations are rejected", async () => {
  const { rules } = await setup();
  const ingested = await ingestAgentFindings({ findings: [], results: [{ ruleId: "SEC-SCR-001", state: "PASS", note: "no secrets found in lib or config" }], topics: [{ topic: "ux-keyboard-experience", status: "inspected" }, { topic: "ux-async-states", status: "skipped" }] }, rules, app);
  assert.equal(ingested.results.length, 1);
  assert.equal(ingested.topics.length, 1);
  assert.equal(ingested.rejected.length, 1);
});

test("deterministic validator catches a token stored in shared preferences through a constant key", async () => {
  const report = await runAudit({ frameworkRoot: root, target: app, now });
  const hit = report.findings.find((f) => f.ruleId === "STO-LOC-001");
  assert.ok(hit);
  assert.match(hit.location?.file ?? "", /token_store\.dart$/);
  assert.equal(report.findings.filter((f) => f.ruleId === "STO-LOC-001").length, 1);
});

test("web capability detectors see template-literal fetch calls and parameterized routes", () => {
  const find = (name: string) => capabilityDetectors.find((d) => d.name === name)?.content;
  assert.ok(find("httpClient")?.test("const r = await fetch(`${base}${path}`, init);"));
  assert.ok(find("deepLinks")?.test('<Route path="/products/:id" element={<P />} />'));
  assert.ok(!find("deepLinks")?.test('<Route path="/login" element={<L />} />'));
});
