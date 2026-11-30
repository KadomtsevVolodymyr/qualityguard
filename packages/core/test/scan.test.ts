import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmod, cp, mkdir, mkdtemp, rm, symlink, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RunPhaseError,
  advanceRun,
  buildReportModel,
  createBoundedReader,
  defaultConfig,
  discoverProject,
  hashFilesStreaming,
  loadRules,
  loadSources,
  parseCliJson,
  renderHtmlReport,
  resolveScan,
  runAudit,
  scanTree,
  configSchema
} from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const now = new Date("2026-11-30T12:00:00Z");

async function temp(): Promise<string> {
  return mkdtemp(join(tmpdir(), "qg-scan-"));
}

async function put(base: string, rel: string, text = "x"): Promise<void> {
  await mkdir(dirname(join(base, rel)), { recursive: true });
  await writeFile(join(base, rel), text);
}

async function sparse(base: string, rel: string, bytes: number): Promise<void> {
  await mkdir(dirname(join(base, rel)), { recursive: true });
  await writeFile(join(base, rel), "");
  await truncate(join(base, rel), bytes);
}

async function flutterProject(base: string): Promise<void> {
  await put(base, "pubspec.yaml", "name: demo\nflutter:\n  uses-material-design: true\n");
  await put(base, "lib/main.dart", "void main() {}\n");
}

test("excluded and generated directories are pruned before they are entered", async () => {
  const dir = await temp();
  await flutterProject(dir);
  for (const generated of [".dart_tool/deep/inner", "build/outputs", "node_modules/pkg", "ios/Pods/Lib", "android/.gradle/cache", ".venv/lib", "video/raw"]) await put(dir, `${generated}/file.json`, "{}");
  await put(dir, ".venv/pyvenv.cfg", "home = /usr/bin");
  await put(dir, "video/raw/clip.mp4", "binary");
  const locked = [join(dir, ".dart_tool/deep/inner"), join(dir, "build/outputs"), join(dir, "node_modules/pkg"), join(dir, "video/raw")];
  for (const path of locked) await chmod(path, 0o000);
  try {
    const result = await scanTree(await resolveScan(dir, { excludePaths: ["video/*"] }));
    assert.deepEqual(result.summary.unreadableDirectories, []);
    assert.deepEqual(result.files.sort(), ["lib/main.dart", "pubspec.yaml"]);
    const excluded = result.summary.excludedDirectories.map((d) => d.path);
    for (const path of [".dart_tool", "build", "node_modules", "ios/Pods", "android/.gradle", ".venv", "video"]) assert.ok(excluded.includes(path), path);
  } finally {
    for (const path of locked) await chmod(path, 0o755);
    await rm(dir, { recursive: true, force: true });
  }
});

test("build-like directories that are real source folders are kept", async () => {
  const dir = await temp();
  await flutterProject(dir);
  await put(dir, "lib/src/build/builder.dart", "class Builder {}\n");
  await put(dir, "lib/src/dist/dist.dart", "class Dist {}\n");
  await put(dir, "supabase/migrations/001.sql", "select 1;\n");
  await put(dir, "ios/Runner/Info.plist", "<plist/>");
  await put(dir, "android/app/src/main/AndroidManifest.xml", "<manifest/>");
  const result = await scanTree(await resolveScan(dir));
  for (const f of ["lib/src/build/builder.dart", "lib/src/dist/dist.dart", "supabase/migrations/001.sql", "ios/Runner/Info.plist", "android/app/src/main/AndroidManifest.xml"]) assert.ok(result.files.includes(f), f);
  await rm(dir, { recursive: true, force: true });
});

test("explicit inclusion overrides win over built-in and configured exclusions", async () => {
  const dir = await temp();
  await flutterProject(dir);
  await put(dir, "build/keep/evidence.json", "{}");
  await put(dir, "build/drop/noise.json", "{}");
  await put(dir, "video/notes/policy.json", "{}");
  await put(dir, "video/clips/readme.json", "{}");
  await put(dir, ".qualityguardignore", "video/*\n!video/notes/policy.json\n");
  const result = await scanTree(await resolveScan(dir, { includePaths: ["build/keep/evidence.json"] }));
  assert.ok(result.files.includes("build/keep/evidence.json"));
  assert.ok(result.files.includes("video/notes/policy.json"));
  assert.ok(!result.files.includes("build/drop/noise.json"));
  assert.ok(!result.files.includes("video/clips/readme.json"));
  await rm(dir, { recursive: true, force: true });
});

test("git discovery prunes ignored directories and still finds untracked source files", async () => {
  const dir = await temp();
  await flutterProject(dir);
  await put(dir, ".gitignore", "/generated/\n.env\n");
  await put(dir, "generated/big.json", "{}");
  await put(dir, ".env", "TOKEN=1");
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["add", "pubspec.yaml", "lib/main.dart", ".gitignore"], { cwd: dir });
  await put(dir, "lib/untracked_feature.dart", "class Untracked {}\n");
  const result = await scanTree(await resolveScan(dir));
  assert.equal(result.summary.mode, "git+walk");
  assert.ok(result.files.includes("lib/untracked_feature.dart"));
  assert.ok(result.files.includes(".env"));
  assert.ok(!result.files.includes("generated/big.json"));
  await rm(dir, { recursive: true, force: true });
});

test("non-git projects honour .gitignore directory patterns", async () => {
  const dir = await temp();
  await flutterProject(dir);
  await put(dir, ".gitignore", "generated/\n");
  await put(dir, "generated/big.json", "{}");
  await put(dir, "lib/generated/keep.dart", "class K {}\n");
  const result = await scanTree(await resolveScan(dir));
  assert.equal(result.summary.mode, "walk");
  assert.ok(!result.files.includes("generated/big.json"));
  assert.ok(!result.files.includes("lib/generated/keep.dart"));
  await rm(dir, { recursive: true, force: true });
});

test("symbolic link cycles and outside links neither hang nor leak into the index", async () => {
  const dir = await temp();
  const outside = await temp();
  await flutterProject(dir);
  await put(outside, "secret.dart", "class S {}\n");
  await symlink("..", join(dir, "lib/loop"));
  await symlink(".", join(dir, "self"));
  await symlink(outside, join(dir, "outside"));
  await symlink(join(outside, "secret.dart"), join(dir, "lib/secret.dart"));
  await symlink(join(dir, "lib/main.dart"), join(dir, "lib/alias.dart"));
  const result = await scanTree(await resolveScan(dir));
  assert.deepEqual(result.files.filter((f) => f.includes("loop") || f.startsWith("self") || f.startsWith("outside") || f.endsWith("secret.dart")), []);
  assert.ok(result.files.includes("lib/alias.dart"));
  assert.ok(result.summary.symlinksSkipped.length >= 4);
  await rm(dir, { recursive: true, force: true });
  await rm(outside, { recursive: true, force: true });
});

test("deep directory trees are walked iteratively and the depth limit is reported", async () => {
  const dir = await temp();
  await flutterProject(dir);
  const nested = (levels: number) => Array.from({ length: levels }, (_, i) => `d${i}`).join("/");
  await put(dir, `${nested(10)}/ok.dart`, "class A {}\n");
  await put(dir, `${nested(30)}/too_deep.dart`, "class B {}\n");
  const result = await scanTree(await resolveScan(dir));
  assert.ok(result.files.includes(`${nested(10)}/ok.dart`));
  assert.ok(!result.files.includes(`${nested(30)}/too_deep.dart`));
  assert.ok(result.summary.directoriesBeyondDepth.length > 0);
  const raised = await scanTree(await resolveScan(dir, { limits: { maxDepth: 40 } }));
  assert.ok(raised.files.includes(`${nested(30)}/too_deep.dart`));
  await rm(dir, { recursive: true, force: true });
});

test("thousands of source files are indexed with bounded read memory", async () => {
  const dir = await temp();
  await flutterProject(dir);
  for (let i = 0; i < 40; i += 1) for (let j = 0; j < 50; j += 1) await put(dir, `lib/f${i}/file${j}.dart`, `class C${i}_${j} {}\n`);
  const manifest = await discoverProject(dir);
  assert.equal(manifest.sourceFiles.length, 2002);
  assert.ok(manifest.scan);
  assert.equal(manifest.scan?.filesIncluded, 2002);
  await rm(dir, { recursive: true, force: true });
});

test("the bounded reader refuses oversized and binary files and keeps its cache within budget", async () => {
  const dir = await temp();
  await put(dir, "small.dart", "class A {}\n");
  await put(dir, "second.dart", "y".repeat(400));
  await put(dir, "third.dart", "z".repeat(400));
  await sparse(dir, "generated.json", 50 * 1024 * 1024);
  await writeFile(join(dir, "blob.json"), Buffer.from([0, 1, 2, 3]));
  await sparse(dir, "movie.mp4", 3 * 1024 * 1024 * 1024);
  const reader = createBoundedReader(dir, { maxFileBytes: 1024 * 1024, maxCacheBytes: 1000 });
  assert.equal(await reader.read("small.dart"), "class A {}\n");
  await reader.read("second.dart");
  await reader.read("third.dart");
  await assert.rejects(reader.read("generated.json"), /maxFileBytes/);
  await assert.rejects(reader.read("blob.json"), /binary/);
  await assert.rejects(reader.read("movie.mp4"), /non-source binary/);
  assert.equal(reader.unverifiedReason("movie.mp4"), undefined);
  const stats = reader.stats();
  assert.ok(stats.cachePeakBytes <= 1000, `cache peak ${stats.cachePeakBytes}`);
  assert.ok(stats.cacheEvictions >= 1);
  assert.ok(stats.bytesRead < 4096);
  assert.ok(stats.unverified.some((u) => u.file === "generated.json"));
  assert.ok(stats.unverified.some((u) => u.file === "blob.json"));
  await rm(dir, { recursive: true, force: true });
});

test("streaming hashes cover small files by content and huge files by metadata", async () => {
  const dir = await temp();
  await put(dir, "a.dart", "one");
  await sparse(dir, "huge.json", 200 * 1024 * 1024);
  const first = await hashFilesStreaming(dir, ["a.dart", "huge.json"], 1024 * 1024);
  await put(dir, "a.dart", "two");
  const second = await hashFilesStreaming(dir, ["a.dart", "huge.json"], 1024 * 1024);
  assert.notEqual(first, second);
  await rm(dir, { recursive: true, force: true });
});

test("file-level excludePaths drop matching files and report the count", async () => {
  const dir = await temp();
  await flutterProject(dir);
  await put(dir, "lib/model.g.dart", "part of 'model.dart';\n");
  const result = await scanTree(await resolveScan(dir, { excludePaths: ["**/*.g.dart"] }));
  assert.ok(!result.files.includes("lib/model.g.dart"));
  assert.equal(result.summary.filesExcluded, 1);
  await rm(dir, { recursive: true, force: true });
});

test("findings and bytes read do not depend on large irrelevant artifacts", async () => {
  const small = await temp();
  const large = await temp();
  const fixture = resolve(root, "fixtures/flutter-flawed");
  await cp(fixture, small, { recursive: true });
  await cp(fixture, large, { recursive: true });
  for (const artifact of ["build/app/outputs/huge.json", ".dart_tool/flutter_build/huge.json", "node_modules/pkg/huge.json", "ios/Pods/Big/huge.json", "video/studio/node_modules/dep/huge.json"]) await sparse(large, artifact, 2 * 1024 * 1024 * 1024);
  await sparse(large, "video/final.mp4", 4 * 1024 * 1024 * 1024);
  await put(large, ".venv/pyvenv.cfg", "home = /usr/bin");
  for (let i = 0; i < 300; i += 1) await put(large, `.venv/lib/mod${i}.py`, "import os\n");
  const config = configSchema.parse({ version: 1, audit: { excludePaths: ["video/*"] } });
  const a = await runAudit({ frameworkRoot: root, target: small, now, config, fullAudit: true });
  const b = await runAudit({ frameworkRoot: root, target: large, now, config, fullAudit: true });
  const key = (r: typeof a) => JSON.stringify({ findings: r.findings, results: r.results, summary: r.summary, files: r.manifest.sourceFiles });
  assert.equal(key(a), key(b));
  assert.equal(a.resources?.io.bytesRead, b.resources?.io.bytesRead);
  assert.equal(a.resources?.io.cachePeakBytes, b.resources?.io.cachePeakBytes);
  assert.ok((b.resources?.scan.directoriesExcluded ?? 0) >= 5);
  assert.ok((b.resources?.io.bytesRead ?? Infinity) < 8 * 1024 * 1024);
  await rm(small, { recursive: true, force: true });
  await rm(large, { recursive: true, force: true });
});

test("a check whose file exceeds the configured limit is reported as unverified, never as passed", async () => {
  const dir = await temp();
  await cp(resolve(root, "fixtures/flutter-flawed"), dir, { recursive: true });
  const tight = configSchema.parse({ version: 1, audit: { limits: { maxFileBytes: 40 } } });
  const report = await runAudit({ frameworkRoot: root, target: dir, now, config: tight, fullAudit: true });
  const unverified = report.results.filter((r) => r.state === "UNVERIFIED" && r.source === "validator");
  assert.ok(unverified.length > 0);
  assert.ok(unverified.every((r) => /resource limits/.test(r.reason)));
  assert.ok((report.resources?.io.unverified.length ?? 0) > 0);
  await rm(dir, { recursive: true, force: true });
});

test("the HTML report carries resource diagnostics", async () => {
  const report = await runAudit({ frameworkRoot: root, target: resolve(root, "fixtures/flutter-clean"), now, config: defaultConfig() });
  const { rules } = await loadRules(resolve(root, "rules"));
  const { sources } = await loadSources(resolve(root, "registries/sources"));
  const html = renderHtmlReport(buildReportModel({ report, rules, sources, policyRows: [], auditId: "resources" }));
  assert.match(html, /Resource usage and scan scope/);
  assert.match(html, /"peakRssBytes":\d+/);
  assert.ok((report.resources?.memory.peakRssBytes ?? 0) > 0);
});

test("subprocess failures surface as phase errors instead of JSON parse errors", () => {
  const args = ["plan", "/project"];
  const expectFailure = (result: Parameters<typeof parseCliJson>[2], kind: RunPhaseError["kind"], text: RegExp) => {
    try {
      parseCliJson("plan", args, result);
      assert.fail("expected a failure");
    } catch (error) {
      assert.ok(error instanceof RunPhaseError, String(error));
      assert.equal(error.kind, kind);
      assert.equal(error.phase, "plan");
      assert.match(error.message, text);
      assert.doesNotMatch(error.message, /Unexpected end of JSON/);
    }
  };
  expectFailure({ stdout: "", stderr: "FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory", code: null, signal: "SIGABRT" }, "out-of-memory", /ran out of memory/);
  expectFailure({ stdout: "", stderr: "", code: null, signal: "SIGKILL" }, "out-of-memory", /plan phase/);
  expectFailure({ stdout: "{\"a\":1}", stderr: "boom", code: 1, signal: null }, "failed-exit", /code 1[\s\S]*boom/);
  expectFailure({ stdout: "", stderr: "warning", code: 0, signal: null }, "no-output", /no output/);
  expectFailure({ stdout: "   \n", stderr: "", code: 0, signal: null }, "no-output", /no output/);
  expectFailure({ stdout: "{\"queue\":[", stderr: "", code: 0, signal: null }, "incomplete-output", /incomplete or invalid JSON/);
  assert.deepEqual(parseCliJson("plan", args, { stdout: "{\"queue\":[]}", stderr: "", code: 0, signal: null }), { queue: [] });
});

test("a crashed plan subprocess aborts the run with a phase error and writes no completed state", async () => {
  const dir = await temp();
  const target = join(dir, "app");
  await cp(resolve(root, "fixtures/flutter-flawed"), target, { recursive: true });
  const { rules } = await loadRules(resolve(root, "rules"));
  const runDir = join(dir, "runs", "full");
  const crash = (result: { stdout: string; stderr: string; code: number | null; signal: string | null }) =>
    advanceRun({ frameworkRoot: root, target, mode: "full", rules, frameworkVersion: "test", runDir, cli: async () => result });
  await assert.rejects(crash({ stdout: "", stderr: "FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory", code: 134, signal: null }), (error: unknown) => error instanceof RunPhaseError && error.phase === "plan" && error.kind === "out-of-memory");
  await assert.rejects(crash({ stdout: "{\"queue\":", stderr: "", code: 0, signal: null }), (error: unknown) => error instanceof RunPhaseError && error.kind === "incomplete-output");
  const { stat } = await import("node:fs/promises");
  await assert.rejects(stat(join(runDir, "state.json")));
  await rm(dir, { recursive: true, force: true });
});
