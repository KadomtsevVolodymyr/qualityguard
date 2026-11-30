import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdtemp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { applyPlan, builtinFixers, discoverProject, fingerprintOf, loadRules, planRemediation, rollback, type Finding, type Fixer, type Rule } from "../src/index.js";
import { moreFixers } from "../src/fixers/index.js";
import { buildAgentRemediationBundle } from "../src/agent-remediation.js";
import { builtinValidators } from "../src/validators/index.js";
import type { ValidatorContext } from "../src/validators/types.js";
import type { RemediationTask } from "../src/report-model.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const fixtures = resolve(root, "fixtures/fixers");
const today = new Date("2026-01-01T00:00:00Z");
const fixers: readonly Fixer[] = [...builtinFixers, ...moreFixers];

async function hitsFor(dir: string, ruleId: string): Promise<Finding[]> {
  const manifest = await discoverProject(dir);
  const context: ValidatorContext = { manifest, readFile: (p) => readFile(join(dir, p), "utf8") };
  const out: Finding[] = [];
  for (const v of builtinValidators) {
    if (v.ruleId !== ruleId || !v.supports(manifest)) continue;
    for (const hit of await v.run(context)) {
      out.push({
        fingerprint: fingerprintOf(ruleId, hit.location, hit.observed),
        ruleId,
        skillIds: [],
        state: "FAIL",
        severity: "low",
        remediationRisk: "low",
        confidence: hit.confidence,
        location: hit.location,
        expected: "x",
        observed: hit.observed,
        evidence: hit.evidence,
        applicability: "applies",
        recommendation: "x",
        aiAssisted: false
      });
    }
  }
  return out;
}

async function hashTree(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const full = join(entry.parentPath, entry.name);
    if (full.includes(".qualityguard")) continue;
    out[full.slice(dir.length)] = createHash("sha256").update(await readFile(full)).digest("hex");
  }
  return out;
}

function isSubsequence(small: string[], big: string[]): string[] | undefined {
  const extra: string[] = [];
  let i = 0;
  for (const line of big) {
    if (i < small.length && small[i] === line) i += 1;
    else extra.push(line);
  }
  return i === small.length ? extra : undefined;
}

async function copyFixture(name: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "qg-fixers-"));
  await cp(join(fixtures, name), dir, { recursive: true });
  return dir;
}

let rulesCache: Rule[] | undefined;
async function rules(): Promise<Rule[]> {
  rulesCache ??= (await loadRules(resolve(root, "rules"))).rules;
  return rulesCache;
}

const cases: Array<{ ruleId: string; file: string; added: RegExp[] }> = [
  { ruleId: "MEM-LCY-001", file: "lib/controllers.dart", added: [/^\s*_name\.dispose\(\);$/, /^\s*_scroll\.dispose\(\);$/, /^\s*_focus\?\.dispose\(\);$/] },
  { ruleId: "MEM-LCY-002", file: "lib/subs.dart", added: [/^\s*_sub\?\.cancel\(\);$/] },
  { ruleId: "MEM-LCY-003", file: "lib/timer.dart", added: [/^\s*_ticker\.cancel\(\);$/] },
  { ruleId: "MEM-LCY-005", file: "lib/mounted.dart", added: [] },
  { ruleId: "UX-INP-001", file: "lib/dismiss.dart", added: [] },
  { ruleId: "UX-INP-003", file: "lib/email.dart", added: [] }
];

for (const c of cases) {
  test(`fixer ${c.ruleId}: positive fixture is fixed, minimal, and rollback restores bytes`, async () => {
    const dir = await copyFixture("positive");
    const read = (f: string) => readFile(join(dir, f), "utf8");
    const findings = (await hitsFor(dir, c.ruleId)).filter((f) => f.location?.file === c.file);
    assert.ok(findings.length > 0);
    const before = await read(c.file);
    const treeBefore = await hashTree(dir);
    const items = await planRemediation(findings, await rules(), fixers, read, { maxRisk: "low" });
    assert.ok(items.every((i) => i.decision === "propose"), JSON.stringify(items.map((i) => [i.decision, i.reason])));
    const record = await applyPlan(dir, items, today);
    const after = await read(c.file);
    assert.notEqual(after, before);
    assert.equal((await hitsFor(dir, c.ruleId)).filter((f) => f.location?.file === c.file).length, 0);
    const extra = isSubsequence(before.split("\n"), after.split("\n"));
    if (c.added.length > 0) {
      assert.ok(extra, "every original line must survive unchanged or be extended");
      assert.equal(extra.length, c.added.length);
      c.added.forEach((re) => assert.ok(extra.some((l) => re.test(l)), `missing added line ${re}`));
    } else {
      assert.equal(after.split("\n").length, before.split("\n").length);
      const changed = after.split("\n").filter((l, i) => l !== before.split("\n")[i]);
      assert.equal(changed.length, 1);
    }
    const treeAfter = await hashTree(dir);
    for (const [path, hash] of Object.entries(treeBefore)) if (path !== `/${c.file}`) assert.equal(treeAfter[path], hash, `unrelated file changed: ${path}`);
    const recordFile = join(dir, ".qualityguard/changes", `${record.id}.json`);
    const restored = await rollback(dir, recordFile);
    assert.deepEqual(restored.restored, [c.file]);
    assert.equal(Buffer.compare(Buffer.from(await read(c.file)), Buffer.from(before)), 0);
    assert.deepEqual(await hashTree(dir), treeBefore);
  });
}

test("fixers: negative fixtures produce validator hits but no proposal", async () => {
  const dir = await copyFixture("negative");
  const read = (f: string) => readFile(join(dir, f), "utf8");
  const expected: Record<string, string[]> = {
    "MEM-LCY-001": ["lib/public_field.dart", "lib/two_states.dart"],
    "MEM-LCY-002": ["lib/no_dispose.dart"],
    "MEM-LCY-003": ["lib/local_var.dart"],
    "MEM-LCY-005": ["lib/unbraced_if.dart"],
    "UX-INP-001": ["lib/two_scrolls.dart"]
  };
  for (const [ruleId, files] of Object.entries(expected)) {
    const fixer = fixers.find((f) => f.ruleId === ruleId);
    assert.ok(fixer);
    const findings = await hitsFor(dir, ruleId);
    for (const file of files) {
      const own = findings.filter((f) => f.location?.file === file);
      assert.ok(own.length > 0, `${ruleId} should still flag ${file}`);
      for (const finding of own) assert.equal(await fixer.propose(finding, read), undefined, `${ruleId} ${file}`);
    }
  }
  const kb = fixers.find((f) => f.ruleId === "UX-INP-003");
  const stub: Finding = { ...(await hitsFor(await copyFixture("positive"), "UX-INP-003"))[0] as Finding, observed: "something else" };
  assert.equal(await kb?.propose(stub, read), undefined);
});

test("fixers: proposals in test files, goldens and snapshots are rejected by the plan", async () => {
  const dir = await mkdtemp(join(tmpdir(), "qg-fixers-test-"));
  await cp(join(fixtures, "positive"), dir, { recursive: true });
  const source = await readFile(join(dir, "lib/timer.dart"), "utf8");
  const paths = ["test/timer_widget_test.dart", "lib/timer_test.dart", "integration_test/app.dart", "lib/__snapshots__/timer.dart"];
  for (const rel of paths) {
    await mkdir(dirname(join(dir, rel)), { recursive: true });
    await writeFile(join(dir, rel), source);
  }
  const read = (f: string) => readFile(join(dir, f), "utf8");
  const base = (await hitsFor(dir, "MEM-LCY-003")).find((f) => f.location?.file === "lib/timer.dart") as Finding;
  const findings = paths.map((file) => ({ ...base, fingerprint: `fp-${file}`, location: { file, line: base.location?.line ?? 1 } }));
  const items = await planRemediation(findings, await rules(), fixers, read, { maxRisk: "low" });
  assert.equal(items.length, paths.length);
  assert.ok(items.every((i) => i.decision === "excluded" && /test integrity/.test(i.reason)), JSON.stringify(items.map((i) => i.decision)));
  const before = await hashTree(dir);
  await applyPlan(dir, items, today);
  assert.deepEqual(await hashTree(dir), before);
  for (const fixer of moreFixers) {
    const edit = await fixer.propose({ ...base, ruleId: fixer.ruleId, location: { file: "lib/readme.txt", line: 1 } }, async () => "not dart");
    assert.equal(edit, undefined);
  }
});

test("fixers: every fixer maps to an autofix-eligible, low-risk rule", async () => {
  const byId = new Map((await rules()).map((r) => [r.id, r]));
  for (const f of moreFixers) {
    const rule = byId.get(f.ruleId);
    assert.ok(rule && rule.autofix !== "none", f.ruleId);
    assert.ok(rule.fixRisk === "trivial" || rule.fixRisk === "low", f.ruleId);
  }
});

test("agent remediation bundle is self-contained markdown plus JSON", () => {
  const finding = { fingerprint: "fp1", ruleId: "MEM-LCY-003", observed: "Timer leaks", evidence: "t at a.dart:3", location: { file: "a.dart", line: 3 } } as Finding;
  const task = {
    id: "RT-MEM-LCY-003", priority: "P2", ruleId: "MEM-LCY-003", category: "performance", title: "Timers cancelled", why: "why", where: [{ file: "a.dart", line: 3 }],
    findingFingerprints: ["fp1"], smallestSolution: "s", steps: ["Cancel it"], mustRemainUnchanged: ["business logic"], verification: ["rerun"], completionCriteria: ["No leak"],
    regressionRisks: ["risk"], dependsOn: [], requiresApproval: false, complexity: "low", agentInstruction: ""
  } as RemediationTask;
  const { markdown, json } = buildAgentRemediationBundle([task], [finding]);
  for (const part of ["### Problem", "### Evidence", "### Scope", "### Constraints", "### Steps", "### Acceptance criteria", "### Test integrity", "### Stop and ask", "a.dart:3"]) assert.ok(markdown.includes(part), part);
  assert.equal(json.tasks[0]?.evidence[0]?.line, 3);
  assert.equal(json.tasks.length, 1);
});
