import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const validation = JSON.parse(readFileSync(resolve(root, "registries/fixture-validation.json"), "utf8")).apps;
const same = (a, b) => a.ruleId === b.ruleId && a.file === b.file && Math.abs((a.line ?? 0) - (b.line ?? 0)) <= 4;

for (const [app, v] of Object.entries(validation)) {
  for (const variant of ["flawed", "clean"]) {
    const path = resolve(root, `fixtures/apps/${app}-${variant}/expected.json`);
    const expected = JSON.parse(readFileSync(path, "utf8"));
    const seeded = [];
    const questionable = [];
    const dropped = [];
    for (const s of expected.seeded) {
      const verdict = v.seeded.find((x) => x.app === variant && same(x, s))?.verdict ?? "VALID";
      if (verdict === "VALID") seeded.push(s);
      else if (verdict === "QUESTIONABLE") questionable.push({ ruleId: s.ruleId, file: s.file, line: s.line, why: `seeded entry judged questionable by independent validation: ${s.why}` });
      else dropped.push(`${s.ruleId} ${s.file}:${s.line}`);
    }
    const confirmed = [];
    for (const a of v.adjudication.filter((x) => x.app === variant)) {
      const entry = { ruleId: a.ruleId, file: a.file, line: a.line, why: a.reason };
      if (a.priorVerdict === "VALID_UNSEEDED" && a.verdict === "VALID_UNSEEDED") confirmed.push(entry);
      else if (a.priorVerdict !== "FALSE_POSITIVE" || a.verdict !== "FALSE_POSITIVE") questionable.push(entry);
    }
    expected.seeded = seeded;
    expected.confirmedUnseeded = confirmed;
    expected.questionable = questionable;
    writeFileSync(path, JSON.stringify(expected, null, 2) + "\n");
    process.stdout.write(`${app}-${variant}: seeded ${seeded.length}, confirmedUnseeded ${confirmed.length}, questionable ${questionable.length}${dropped.length ? `, dropped invalid: ${dropped.join(", ")}` : ""}\n`);
  }
}
