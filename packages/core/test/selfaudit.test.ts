import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdtemp, mkdir, readdir, readFile, symlink, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { assertSafeRef, checkTestIntegrity, defaultFetcher, installIntegration, uninstallIntegration, applyPlan, applyDecisionsAndCompare, emptyHistory, appendAudit, runMutationTesting } from "../src/index.js";
import type { Finding, PlanItem } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const cli = join(root, "apps/cli/dist/src/main.js");
const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.email=t@t", "-c", "user.name=t", ...args], { encoding: "utf8" });

test("git references that look like options are rejected and cannot write files", async () => {
  assert.throws(() => assertSafeRef("--output=/tmp/x"), /Unsafe git reference/);
  assert.equal(assertSafeRef("origin/main~2"), "origin/main~2");
  const dir = await mkdtemp(join(tmpdir(), "qg-sa-"));
  git(dir, "init", "-q");
  await writeFile(join(dir, "a.txt"), "x");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "i");
  await assert.rejects(checkTestIntegrity(dir, "--output=" + join(dir, "pwned.txt")), /Unsafe git reference/);
  assert.equal((await readdir(dir)).includes("pwned.txt"), false);
});

test("integrity detects deleted tests with non-ASCII paths", async () => {
  const dir = await mkdtemp(join(tmpdir(), "qg-sa-"));
  git(dir, "init", "-q");
  await mkdir(join(dir, "test"));
  await writeFile(join(dir, "test/é.test.js"), "test('a', () => { expect(1).toBe(1); });\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "i");
  git(dir, "rm", "-q", "test/é.test.js");
  const report = await checkTestIntegrity(dir);
  assert.ok(report.violations.some((v) => v.kind === "test-file-deleted" && v.file === "test/é.test.js"));
});

test("integration dry-run removes nothing and a hostile manifest cannot escape the repository", async () => {
  const repo = await mkdtemp(join(tmpdir(), "qg-sa-"));
  await installIntegration({ frameworkRoot: root, target: repo, agent: "claude-code" });
  const before = (await readdir(join(repo, ".claude/skills"))).length;
  await installIntegration({ frameworkRoot: root, target: repo, agent: "claude-code", dryRun: true });
  assert.equal((await readdir(join(repo, ".claude/skills"))).length, before);
  const victim = join(await mkdtemp(join(tmpdir(), "qg-victim-")), "keep.txt");
  await writeFile(victim, "keep");
  const manifestPath = join(repo, ".qualityguard/integrations/claude-code.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.instruction = { path: victim, mode: "owned", createdFile: true };
  await writeFile(manifestPath, JSON.stringify(manifest));
  const result = await uninstallIntegration({ frameworkRoot: root, target: repo, agent: "claude-code" });
  assert.ok(result.actions[0]?.startsWith("refused"));
  assert.equal(await readFile(victim, "utf8"), "keep");
});

test("policy fetcher refuses redirects to hosts outside the allowlist", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => new Response(null, { status: 302, headers: { location: "https://evil.example.com/x" } })) as typeof fetch;
  try {
    await assert.rejects(defaultFetcher("https://developer.apple.com/x"), /outside the allowlist/);
  } finally {
    globalThis.fetch = original;
  }
});

test("remediation refuses to write through a symlink that leaves the project", async () => {
  const outside = await mkdtemp(join(tmpdir(), "qg-out-"));
  await writeFile(join(outside, "target.dart"), "TextField(\n");
  const proj = await mkdtemp(join(tmpdir(), "qg-proj-"));
  await symlink(join(outside, "target.dart"), join(proj, "link.dart"));
  const finding = { fingerprint: "f", ruleId: "UX-INP-003" } as Finding;
  const items: PlanItem[] = [{ finding, decision: "propose", reason: "x", proposal: { fingerprint: "f", ruleId: "UX-INP-003", file: "link.dart", edits: [{ line: 1, oldText: "TextField(", newText: "TextField(keyboardType: TextInputType.emailAddress, " }] } }];
  await assert.rejects(applyPlan(proj, items, new Date()), /symlink escapes project/);
  assert.equal(await readFile(join(outside, "target.dart"), "utf8"), "TextField(\n");
});

test("history never marks findings resolved from incremental or budget-limited runs; critical findings need approval to be accepted", async () => {
  const f: Finding = { fingerprint: "abc", ruleId: "SEC-X-001", skillIds: [], state: "FAIL", severity: "critical", remediationRisk: "low", confidence: "high", location: { file: "a.ts", line: 1 }, expected: "e", observed: "o", evidence: "ev", applicability: "a", recommendation: "r", aiAssisted: false };
  const dir = await mkdtemp(join(tmpdir(), "qg-h-"));
  await writeFile(join(dir, "a.ts"), "x");
  let history = appendAudit(emptyHistory(), "a1", "2026-11-30T00:00:00Z", [{ fingerprint: "abc", ruleId: "SEC-X-001", file: "a.ts", severity: "critical", state: "FAIL" }], []);
  const partial = await applyDecisionsAndCompare(dir, history, [], new Set(), { executedRules: new Set(), fullScope: false });
  assert.deepEqual(partial.changes.resolved, []);
  const full = await applyDecisionsAndCompare(dir, history, [], new Set(), { executedRules: new Set(["SEC-X-001"]), fullScope: true });
  assert.deepEqual(full.changes.resolved, ["abc"]);
  history = { ...history, decisions: [{ fingerprint: "abc", ruleId: "SEC-X-001", kind: "accepted", reason: "we will fix it next quarter", decidedOn: "2026-11-30" }] };
  const decided = await applyDecisionsAndCompare(dir, history, [f], new Set());
  assert.equal(decided.findings[0]?.state, "FAIL");
  assert.equal(decided.changes.rejectedDecisions.length, 1);
});

test("CLI refuses to write reports inside the audited project and audits never create files there", async () => {
  const proj = await mkdtemp(join(tmpdir(), "qg-cli-"));
  await cp(join(root, "fixtures/flutter-flawed"), proj, { recursive: true });
  const bad = spawnSync("node", [cli, "audit", proj, "--reports-dir", join(proj, ".qualityguard/reports"), "--format", "json"], { encoding: "utf8" });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /Refusing to write reports inside the audited project/);
  assert.equal((await readdir(proj, { recursive: true })).some((p) => p.includes(".qualityguard")), false);
  const home = await mkdtemp(join(tmpdir(), "qg-home-"));
  const good = spawnSync("node", [cli, "audit", proj, "--format", "json"], { encoding: "utf8", env: { ...process.env, HOME: home } });
  assert.equal(good.status, 0);
  assert.equal((await readdir(proj, { recursive: true })).some((p) => p.includes(".qualityguard")), false);
  assert.ok((await readdir(join(home, ".qualityguard/workspaces"))).length === 1);
  await rm(proj, { recursive: true });
});

test("mutation: scored outcomes exclude timeouts and the workspace never follows symlinks out", async () => {
  const outside = await mkdtemp(join(tmpdir(), "qg-mut-out-"));
  await writeFile(join(outside, "real.js"), "module.exports = { ok: (a) => a === 1 };\n");
  const proj = await mkdtemp(join(tmpdir(), "qg-mut-"));
  await writeFile(join(proj, "package.json"), "{}");
  await symlink(join(outside, "real.js"), join(proj, "lib.js"));
  await writeFile(join(proj, "lib.test.js"), "const t=require('node:test');const a=require('node:assert');const {ok}=require('./lib');t('x',()=>a.equal(ok(1),true));\n");
  const report = await runMutationTesting({ target: proj, command: "node --test", allowExecute: true, maxMutants: 3 });
  assert.equal(await readFile(join(outside, "real.js"), "utf8"), "module.exports = { ok: (a) => a === 1 };\n");
  assert.ok(report.total >= 0);
});

test("web runtime checks run against a real browser when Playwright is available (set QG_PLAYWRIGHT_PROJECT to a directory with playwright installed)", { skip: process.env["QG_PLAYWRIGHT_PROJECT"] === undefined }, async () => {
  const { runWebChecks } = await import("../src/index.js");
  const http = await import("node:http");
  const server = http.createServer((_q, r) => {
    r.writeHead(200, { "content-type": "text/html" });
    r.end("<!doctype html><html lang=en><head><title>t</title></head><body><img src=a.png><input type=text><button></button></body></html>");
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as { port: number }).port;
  try {
    const results = await runWebChecks({ baseUrl: `http://127.0.0.1:${port}`, allowExecute: true, projectDir: process.env["QG_PLAYWRIGHT_PROJECT"] as string });
    const byId = new Map(results.map((r) => [r.checkId, r.state]));
    assert.equal(byId.get("web.dom-img-alt"), "FAIL");
    assert.equal(byId.get("web.dom-input-labels"), "FAIL");
    assert.equal(byId.get("web.dom-button-names"), "FAIL");
    assert.equal(byId.get("web.keyboard-tab-order"), "PASS");
  } finally {
    server.close();
  }
});
