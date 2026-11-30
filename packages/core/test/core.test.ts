import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules, loadSkills, discoverProject, validateRegistry, splitFrontmatter } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

test("shipped rules validate", async () => {
  const { rules, errors } = await loadRules(resolve(root, "rules"));
  assert.deepEqual(errors, []);
  assert.ok(rules.length >= 5);
});

test("shipped skills validate against the rule registry", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const { skills, errors } = await loadSkills(resolve(root, "skills"), rules);
  assert.deepEqual(errors, []);
  assert.ok(skills.length >= 1);
});

test("registry rejects duplicates, unknown references and uncited mandatory rules", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const base = rules[0];
  assert.ok(base);
  const errors = validateRegistry([
    base,
    { ...base, dependsOn: ["UX-XXX-999"], classification: "mandatory", references: [] }
  ]);
  assert.ok(errors.some((e) => e.includes("duplicate")));
  assert.ok(errors.some((e) => e.includes("unknown rule")));
  assert.ok(errors.some((e) => e.includes("mandatory")));
});

test("frontmatter parser rejects documents without frontmatter", () => {
  assert.equal(splitFrontmatter("# no frontmatter"), undefined);
});

test("discovery detects flutter fixture with evidence", async () => {
  const manifest = await discoverProject(resolve(root, "fixtures/flutter-flawed"));
  const flutter = manifest.detections.find((d) => d.technology === "flutter");
  assert.equal(flutter?.confidence, "confirmed");
  assert.ok(manifest.detections.some((d) => d.technology === "android"));
});

import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { runAudit, redact, renderReport, builtinValidators, evaluateApplicability } from "../src/index.js";

async function treeHash(dir: string): Promise<string> {
  const hash = createHash("sha256");
  const walk = async (d: string): Promise<void> => {
    for (const e of (await readdir(d, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else hash.update(p).update(await readFile(p));
    }
  };
  await walk(dir);
  return hash.digest("hex");
}

test("audit of flawed fixture reports FAIL findings with locations", async () => {
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-flawed") });
  const ids = report.findings.map((f) => f.ruleId).sort();
  assert.deepEqual(ids, ["UX-INP-001", "UX-INP-003"]);
  assert.ok(report.findings.every((f) => f.location?.line !== undefined));
});

test("audit of clean fixture has no false positives", async () => {
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-clean") });
  assert.equal(report.findings.length, 0);
  assert.equal(report.summary.PASS >= 2, true);
});

test("audit never modifies the target and never reports unexecuted rules as PASS", async () => {
  const target = resolve(root, "fixtures/flutter-flawed");
  const before = await treeHash(target);
  const report = await runAudit({ frameworkRoot: root, target });
  assert.equal(await treeHash(target), before);
  const executedIds = new Set(builtinValidators.map((v) => v.ruleId));
  for (const r of report.results) if (r.state === "PASS" || r.state === "FAIL") assert.ok(executedIds.has(r.ruleId), r.ruleId);
});

test("audit is deterministic for fixed time", async () => {
  const now = new Date("2026-11-30T00:00:00Z");
  const a = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-flawed"), now });
  const b = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-flawed"), now });
  const strip = (r: typeof a) => JSON.stringify({ ...r, efficiency: undefined, resources: undefined, manifest: { ...r.manifest, scan: undefined } });
  assert.equal(strip(a), strip(b));
});

test("evidence redaction removes secrets and personal data", () => {
  const text = redact("key AKIAABCDEFGHIJKLMNOP mail a.b@example.com password=hunter22 Bearer abcdefghijklmnop1234");
  assert.ok(!/AKIA|example\.com|hunter22|abcdefghijklmnop1234/.test(text));
});

test("technology-specific rules are not applicable when technology is absent", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const rule = { ...(rules[0] as (typeof rules)[number]), technologies: ["flutter"] };
  const manifest = await discoverProject(resolve(root, "fixtures"));
  assert.equal(evaluateApplicability({ ...rule, technologies: ["django"] }, manifest).status, "not-applicable");
});

test("sarif output is valid JSON with results", async () => {
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-flawed") });
  const sarif = JSON.parse(renderReport(report, "sarif"));
  assert.equal(sarif.version, "2.1.0");
  assert.equal(sarif.runs[0].results.length, 2);
});

import { loadSources, validateReferences } from "../src/index.js";

test("full catalog: sources resolve, mandatory rules are bound to store policy, ids unique", async () => {
  const { rules, errors } = await loadRules(resolve(root, "rules"));
  const { sources, errors: sourceErrors } = await loadSources(resolve(root, "registries/sources"));
  assert.deepEqual([...errors, ...sourceErrors, ...validateReferences(rules, sources)], []);
  assert.ok(rules.length > 800);
});

test("no two rules share a title within the catalog scope", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const seen = new Map<string, string>();
  for (const r of rules) {
    const key = `${r.title.toLowerCase()}|${r.id.split("-")[0]}`;
    assert.equal(seen.has(key), false, `${r.id} duplicates ${seen.get(key)}`);
    seen.set(key, r.id);
  }
  const titles = new Map<string, string[]>();
  for (const r of rules) titles.set(r.title.toLowerCase(), [...(titles.get(r.title.toLowerCase()) ?? []), r.id]);
  const cross = [...titles.values()].filter((ids) => ids.length > 1 && new Set(ids.map((i) => i.split("-")[0]?.slice(0, 3))).size === 1 && !ids.every((i) => /^(APL|GPL)/.test(i)));
  assert.deepEqual(cross, []);
});

test("every rule is referenced by at least one skill", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const { skills } = await loadSkills(resolve(root, "skills"), rules);
  const used = new Set(skills.flatMap((s) => s.rules));
  assert.deepEqual(rules.filter((r) => !used.has(r.id)).map((r) => r.id), []);
});
