import { readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules, scoreFindings, expectedSchema } from "../packages/core/dist/src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { rules } = await loadRules(resolve(root, "rules"));
const severity = new Map(rules.map((r) => [r.id, r.severity]));
const severe = (id) => ["critical", "high"].includes(severity.get(id));
const near = (a, b) => a.ruleId === b.ruleId && a.file === (b.file ?? b.location?.file) && Math.abs((a.line ?? 0) - (b.line ?? b.location?.line ?? 0)) <= 4;
const out = {};

for (const [variant, spec] of Object.entries(config.variants)) {
  const rows = [];
  for (const app of config.apps) {
    const work = join(config.work, variant, app.name);
    rmSync(work, { recursive: true, force: true });
    const args = [resolve(root, "apps/cli/dist/src/main.js"), "audit", app.project, "--reports-dir", join(work, "rep"), "--agent-findings", app.findings.join(","), "--format", "json", "--out", join(work, "o"), "--show-suppressed", ...(spec.noGate ? ["--no-gate"] : [])];
    const verdicts = spec.verdicts ? join(spec.verdicts, `${app.name}.json`) : undefined;
    if (verdicts && existsSync(verdicts)) args.push("--verdicts", verdicts);
    execFileSync("node", args, { stdio: ["ignore", "ignore", "ignore"] });
    const report = JSON.parse(readFileSync(join(work, "o/qualityguard-report.json"), "utf8"));
    const expected = expectedSchema.parse(JSON.parse(readFileSync(app.expected, "utf8")));
    const reported = report.findings.filter((f) => f.state === "FAIL").map((f) => ({ ruleId: f.ruleId, file: f.location?.file, line: f.location?.line, state: f.state }));
    const score = scoreFindings(expected, reported);
    const merged = report.findings.filter((f) => f.state === "FAIL").flatMap((f) => (f.related ?? []).map((r) => ({ ruleId: r.ruleId, file: r.location?.file, line: r.location?.line, state: "FAIL" })));
    const rootCause = scoreFindings(expected, [...reported, ...merged]);
    const rootMissed = new Set(rootCause.missed.map((m) => `${m.ruleId} ${m.file} ${m.line}`));
    const missed = new Set(score.missed.map((m) => `${m.ruleId} ${m.file} ${m.line}`));
    const severeSeeded = expected.seeded.filter((s) => severe(s.ruleId));
    const sample = (config.sample ?? []).filter((s) => s.app === app.name);
    const survived = (s) => [...reported, ...merged].some((f) => near(s, f));
    rows.push({
      app: app.name,
      group: app.group,
      seeded: score.seeded,
      truePositives: score.truePositives,
      severeSeeded: severeSeeded.length,
      rootCauseTruePositives: rootCause.truePositives,
      rootCauseSevereFound: severeSeeded.filter((s) => !rootMissed.has(`${s.ruleId} ${s.file} ${s.line}`)).length,
      severeFound: severeSeeded.filter((s) => !missed.has(`${s.ruleId} ${s.file} ${s.line}`)).length,
      reported: reported.length,
      confirmedUnseeded: score.validUnseeded,
      questionable: score.questionableReported,
      unmatched: score.falsePositives,
      nearMissFalsePositives: score.nearMissFalsePositives,
      suppressed: report.suppressed?.length ?? 0,
      disputed: report.gate?.disputed ?? 0,
      sampleKeptValid: sample.filter((s) => s.verdict === "VALID" && survived(s)).length,
      sampleValid: sample.filter((s) => s.verdict === "VALID").length,
      sampleKeptNoise: sample.filter((s) => s.verdict !== "VALID" && survived(s)).length,
      sampleNoise: sample.filter((s) => s.verdict !== "VALID").length,
      missed: score.missed.map((m) => m.ruleId)
    });
  }
  out[variant] = rows;
}
writeFileSync(config.output, JSON.stringify(out, null, 2) + "\n");
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
for (const [variant, rows] of Object.entries(out)) {
  for (const group of [...new Set(rows.map((r) => r.group)), "all"]) {
    const g = group === "all" ? rows : rows.filter((r) => r.group === group);
    const [tp, seeded, sf, ss] = ["truePositives", "seeded", "severeFound", "severeSeeded"].map((k) => sum(g, k));
    const kv = sum(g, "sampleKeptValid");
    const kn = sum(g, "sampleKeptNoise");
    process.stdout.write(`${variant}\t${group}\trecall ${tp}/${seeded} (with merged ${sum(g, "rootCauseTruePositives")})\tsevere ${sf}/${ss} (merged ${sum(g, "rootCauseSevereFound")})\treported ${sum(g, "reported")}\tgroundTruthMatched ${tp + sum(g, "confirmedUnseeded")}\tunmatched ${sum(g, "unmatched")}\tsampleValidKept ${kv}/${sum(g, "sampleValid")}\tsampleNoiseKept ${kn}/${sum(g, "sampleNoise")}\n`);
  }
}
