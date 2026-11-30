import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const out = process.argv[2] ?? "/tmp/qg-eval2/out";
const adjDir = process.argv[3] ?? "/tmp/qg-eval2/adjudication";
const runs = ["flutter-notes-flawed", "flutter-notes-clean", "react-shop-flawed", "react-shop-clean", "express-orders-flawed", "express-orders-clean", "store-release-flawed", "store-release-clean"];
const rows = [];
const inspected = new Set();
for (const run of runs) {
  const score = JSON.parse(await readFile(join(out, `${run}.pipeline-score.json`), "utf8"));
  const adj = JSON.parse(await readFile(join(adjDir, `${run}.json`), "utf8").catch(() => "[]"));
  const verdict = (u) => adj.find((a) => a.ruleId === u.ruleId && (a.file ?? "").split("/").pop() === (u.file ?? "").split("/").pop())?.verdict ?? "UNADJUDICATED";
  const counts = { VALID_UNSEEDED: 0, FALSE_POSITIVE: 0, UNCLEAR: 0, UNADJUDICATED: 0 };
  for (const u of score.unexpected) counts[verdict(u)] += 1;
  const tp = score.truePositives;
  const judged = tp + counts.VALID_UNSEEDED + counts.FALSE_POSITIVE;
  rows.push({
    run,
    seeded: score.seeded,
    truePositives: tp,
    falseNegatives: score.falseNegatives,
    strictPrecision: score.precision,
    recall: score.recall,
    unexpected: score.unexpected.length,
    ...counts,
    adjustedPrecision: judged === 0 ? null : Math.round(((tp + counts.VALID_UNSEEDED) / judged) * 1000) / 1000
  });
  const agent = JSON.parse(await readFile(join(out, `${run}.json`), "utf8").catch(() => "{}"));
  for (const r of agent.results ?? []) inspected.add(r.ruleId);
  for (const f of agent.findings ?? []) inspected.add(f.ruleId);
}
const flawed = rows.filter((r) => r.run.endsWith("flawed"));
const sum = (k) => flawed.reduce((s, r) => s + r[k], 0);
const cleanRows = rows.filter((r) => r.run.endsWith("clean"));
const aggregate = {
  seeded: sum("seeded"),
  truePositives: sum("truePositives"),
  recall: Math.round((sum("truePositives") / sum("seeded")) * 1000) / 1000,
  strictPrecisionFlawed: Math.round((sum("truePositives") / (sum("truePositives") + sum("unexpected"))) * 1000) / 1000,
  falsePositivesJudged: rows.reduce((s, r) => s + r.FALSE_POSITIVE, 0),
  validUnseeded: rows.reduce((s, r) => s + r.VALID_UNSEEDED, 0),
  unclear: rows.reduce((s, r) => s + r.UNCLEAR, 0),
  unadjudicated: rows.reduce((s, r) => s + r.UNADJUDICATED, 0),
  cleanAppsFindings: cleanRows.reduce((s, r) => s + r.unexpected, 0),
  cleanAppsJudgedFalsePositive: cleanRows.reduce((s, r) => s + r.FALSE_POSITIVE, 0)
};
const judgedTotal = aggregate.truePositives + aggregate.validUnseeded + aggregate.falsePositivesJudged;
aggregate.adjustedPrecision = Math.round(((aggregate.truePositives + aggregate.validUnseeded) / judgedTotal) * 1000) / 1000;
const result = { generatedAt: new Date().toISOString(), rows, aggregate, rulesInspectedByAgents: inspected.size, inspectedRules: [...inspected].sort() };
await writeFile(join(root, "registries/evaluation.json"), JSON.stringify(result, null, 2) + "\n");
const md = [
  "# AI-agent fixture evaluation",
  "",
  "Method: 8 blind runs (4 apps, flawed and clean variants) by haiku-class agents following docs/EVAL_BRIEF.md, merged with the deterministic validators through `qualityguard audit --agent-findings`, scored by `qualityguard eval score` against `expected.json`, then every unexpected finding was adjudicated by an independent sonnet agent against the code. Scripts: `scripts/eval-pipeline.sh`, `scripts/eval-summary.mjs`.",
  "",
  "Strict precision counts every finding outside the seeded list as false. Adjusted precision counts adjudicated VALID_UNSEEDED findings (real defects the fixture author did not seed; the `clean` fixtures contain such defects) as correct and excludes UNCLEAR/UNADJUDICATED.",
  "",
  "| Run | Seeded | TP | FN | Recall | Unexpected | Valid unseeded | False positive | Unclear | Unadjudicated | Strict precision | Adjusted precision |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map((r) => `| ${r.run} | ${r.seeded} | ${r.truePositives} | ${r.falseNegatives} | ${r.recall ?? "n/a"} | ${r.unexpected} | ${r.VALID_UNSEEDED} | ${r.FALSE_POSITIVE} | ${r.UNCLEAR} | ${r.UNADJUDICATED} | ${r.strictPrecision ?? "n/a"} | ${r.adjustedPrecision ?? "n/a"} |`),
  "",
  `Aggregate over flawed apps: recall ${aggregate.recall} (${aggregate.truePositives}/${aggregate.seeded}). Adjusted precision over all runs ${aggregate.adjustedPrecision} (${aggregate.truePositives} TP + ${aggregate.validUnseeded} valid unseeded vs ${aggregate.falsePositivesJudged} judged false positives; ${aggregate.unclear} unclear, ${aggregate.unadjudicated} not adjudicated). Rules the agents inspected at least once: ${inspected.size} of the catalog.`,
  "",
  "Limits: one run per app, one model tier, agents capped at about 45 tool calls so many topics were never opened (those rules stay UNVERIFIED, never PASS). Adjudication is by another model, not by a human. The `clean` fixtures contain real defects the author did not seed, so their finding counts are upper bounds on false positives; the adjudicated columns are the better signal. Fixes made after the final round (privacy-manifest validator scoping, 13 further rule refinements, round-3 findings on lockfile and hygiene rules) are covered by tests but have not been re-run with agents."
].join("\n");
const prev = JSON.parse(await readFile(join(root, "registries/evaluation-round2.json"), "utf8").catch(() => "null"));
let history = "";
if (prev) {
  const a = prev.aggregate;
  history = [
    "",
    "## Round history",
    "",
    "| Round | Recall | Adjusted precision | Judged false positives | Valid unseeded | Notes |",
    "| --- | --- | --- | --- | --- | --- |",
    `| 2 (before instruction and applicability fixes) | ${a.recall} (${a.truePositives}/${a.seeded}) | ${a.adjustedPrecision} | ${a.falsePositivesJudged} | ${a.validUnseeded} | frozen results in registries/evaluation-round2.json |`,
    `| 3 (current) | ${aggregate.recall} (${aggregate.truePositives}/${aggregate.seeded}) | ${aggregate.adjustedPrecision} | ${aggregate.falsePositivesJudged} | ${aggregate.validUnseeded} | after refining 38 rule instructions, infrastructure/CI/database detection and wrapper tracing |`,
    "",
    "Round-to-round differences also reflect model variance (single runs, agents choose which topics to open), so small changes are not evidence of improvement or regression."
  ].join("\n");
}
await writeFile(join(root, "docs/evaluation.md"), md + "\n" + history + "\n");
console.log(md);
