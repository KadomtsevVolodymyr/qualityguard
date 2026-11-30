import { cp, mkdtemp, writeFile, appendFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runAudit, emptyCache } from "../packages/core/dist/src/index.js";

const root = resolve(new URL("..", import.meta.url).pathname);
const projects = [
  { name: "flutter-notes-flawed", small: "lib/main.dart", shared: "pubspec.yaml" },
  { name: "react-shop-flawed", small: null, shared: "package.json" },
  { name: "express-orders-flawed", small: null, shared: "package.json" }
];
const rows = [];
const registryCacheFile = join(await mkdtemp(join(tmpdir(), "qg-bench-reg-")), "registry-cache.json");
const fp = (r) => r.findings.map((f) => f.fingerprint).sort().join(",");

async function firstSource(dir, pick) {
  const r = await runAudit({ frameworkRoot: root, target: dir, depth: "standard" });
  return pick ?? r.manifest.sourceFiles.find((f) => /\.(tsx|ts|js|dart)$/.test(f) && !/test/.test(f));
}

for (const p of projects) {
  const dir = await mkdtemp(join(tmpdir(), "qg-bench-"));
  await cp(resolve(root, "fixtures/apps", p.name), dir, { recursive: true });
  const small = await firstSource(dir, p.small);
  const cache = emptyCache("0.1.0");
  const run = async (scenario, extra = {}) => {
    const t0 = performance.now();
    const r = await runAudit({ frameworkRoot: root, target: dir, cache, registryCacheFile, ...extra });
    const m = r.efficiency.measured;
    rows.push({ project: p.name, scenario, wallMs: Math.round(performance.now() - t0), registryMs: m.registryLoadMs, discoveryMs: m.discoveryMs, staticMs: m.staticMs, uniqueFilesRead: m.uniqueFilesRead, readCalls: m.readCalls, validatorsCached: m.cachedResults, hitRate: m.cacheHitRate, findings: r.findings.length, sig: fp(r) });
    return r;
  };
  const cold = await run("cold full", { fullAudit: true });
  await run("warm full");
  await run("incremental (1 changed file)", { depth: "incremental", changedFiles: [small] });
  const again = await run("repeated, unchanged");
  await appendFile(join(dir, small), "\n");
  const afterSmall = await run("after small local modification");
  await appendFile(join(dir, p.shared), "\n");
  const afterShared = await run("after shared dependency modification");
  const last = rows.filter((r) => r.project === p.name);
  last.find((r) => r.scenario === "repeated, unchanged").consistent = fp(again) === fp(cold);
  last.find((r) => r.scenario === "after small local modification").consistent = fp(afterSmall) === fp(cold);
  last.find((r) => r.scenario === "after shared dependency modification").consistent = fp(afterShared) === fp(cold);
}

const lines = ["# Benchmarks", "", `Measured on ${new Date().toISOString().slice(0, 10)}, node ${process.version}, ${process.platform}. Fixture projects are small (19-25 source files), so absolute times are tiny; the useful signals are file reads, cache hits and finding consistency. No token or cost data is available in this environment and none is reported.`, "", "| Project | Scenario | Wall ms | Registry load ms | Static ms | Unique files read | Read calls | Validators cached | Hit rate | Findings | Same findings as cold full |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"];
for (const r of rows) lines.push(`| ${r.project} | ${r.scenario} | ${r.wallMs} | ${r.registryMs} | ${r.staticMs} | ${r.uniqueFilesRead} | ${r.readCalls} | ${r.validatorsCached} | ${r.hitRate ?? "n/a"} | ${r.findings} | ${r.consistent === undefined ? "n/a" : r.consistent ? "yes" : "no"} |`);
lines.push("", "Notes: incremental audits inspect only the changed file, so their findings legitimately cover that file only. The registry load (rules, sources, skills) is cached by file signature; a full audit (`fullAudit`) bypasses both the registry cache and the validator result cache, so the cold row includes a fresh registry load. A modification invalidates only validators that read the modified file (cache entries record the files each validator read) or that depend on the file list; AI-assisted rules are never cached.");
await writeFile(join(root, "docs/benchmarks.md"), lines.join("\n") + "\n");
console.log(lines.join("\n"));
