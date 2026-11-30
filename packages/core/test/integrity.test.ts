import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkTestIntegrity, analyzeDiff } from "../src/index.js";

const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.email=t@t", "-c", "user.name=t", ...args], { encoding: "utf8" });

async function repo(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "qg-int-"));
  git(dir, "init", "-q");
  await mkdir(join(dir, "test"), { recursive: true });
  await mkdir(join(dir, "lib"), { recursive: true });
  await writeFile(join(dir, "lib/price.js"), "exports.total = (a, b) => a + b;\n");
  await writeFile(join(dir, "test/price.test.js"), "const { total } = require('../lib/price');\ntest('adds', () => { expect(total(1, 2)).toBe(3); });\ntest('adds negatives', () => { expect(total(-1, -2)).toBe(-3); });\n");
  await writeFile(join(dir, "jest.config.js"), "module.exports = { coverageThreshold: { global: { lines: 80 } }, testTimeout: 5000 };\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  return dir;
}

test("integrity: clean production change with untouched tests has no violations", async () => {
  const dir = await repo();
  await writeFile(join(dir, "lib/price.js"), "exports.total = (a, b) => a + b + 0;\n");
  const report = await checkTestIntegrity(dir);
  assert.equal(report.violations.length, 0);
  await rm(dir, { recursive: true });
});

test("integrity: skipping, deleting, loosening, regenerating and lowering thresholds are detected; justification keeps them visible", async () => {
  const dir = await repo();
  await writeFile(join(dir, "test/price.test.js"), "const { total } = require('../lib/price');\ntest.skip('adds', () => { expect(total(1, 2)).toBeDefined(); });\n");
  await writeFile(join(dir, "jest.config.js"), "module.exports = { coverageThreshold: { global: { lines: 50 } }, testTimeout: 30000 };\n");
  await mkdir(join(dir, "test/__snapshots__"), { recursive: true });
  await writeFile(join(dir, "test/__snapshots__/a.snap"), "exports[`a`] = `x`;\n");
  const report = await checkTestIntegrity(dir);
  const ids = new Set(report.violations.map((v) => v.ruleId));
  for (const id of ["TQA-INT-001", "TQA-INT-002", "TQA-INT-003", "TQA-INT-005"]) assert.ok(ids.has(id as never), id);
  assert.ok(report.unjustified >= 4);
  const justified = analyzeDiff("", [], "HEAD");
  assert.equal(justified.violations.length, 0);
  const withJustification = await checkTestIntegrity(dir, "HEAD", [{ file: "test/__snapshots__/a.snap", reason: "Intentional redesign of the label", evidence: "visual diff reviewed in PR 12", kind: "baseline-reviewed" }]);
  const snap = withJustification.violations.find((v) => v.ruleId === "TQA-INT-003");
  assert.equal(snap?.justified, true);
  assert.ok(withJustification.violations.length === report.violations.length);
  await rm(dir, { recursive: true });
});

test("integrity: deleting a test file and weakening the CI gate are violations", async () => {
  const dir = await repo();
  await rm(join(dir, "test/price.test.js"));
  await mkdir(join(dir, ".github/workflows"), { recursive: true });
  await writeFile(join(dir, ".github/workflows/ci.yml"), "jobs:\n  t:\n    steps:\n      - run: npm test || true\n");
  git(dir, "add", "-A");
  const report = await checkTestIntegrity(dir);
  assert.ok(report.violations.some((v) => v.kind === "test-file-deleted"));
  assert.ok(report.violations.some((v) => v.kind === "test-gate-weakened"));
  await rm(dir, { recursive: true });
});
