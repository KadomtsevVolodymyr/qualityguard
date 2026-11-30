import { readdir, readFile, writeFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parse, stringify } from "yaml";

const root = resolve(new URL("..", import.meta.url).pathname);
const patchFile = process.argv[2];
if (!patchFile) {
  console.error("usage: node scripts/apply-enrichment.mjs <patch.json>");
  process.exit(2);
}
const patches = JSON.parse(await readFile(resolve(patchFile), "utf8"));

async function listYaml(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listYaml(p)));
    else if (/\.ya?ml$/.test(e.name)) out.push(p);
  }
  return out;
}

const allowed = new Set(["requires", "agentConditions", "audit", "implementationStatus", "classification", "severity", "fixRisk", "autofix", "platforms", "technologies", "title", "intent", "checks", "acceptanceCriteria", "exceptions", "falsePositiveIndicators", "verificationMethods", "applicability", "dependsOn", "conflictsWith", "supersedes"]);
const index = new Map();
for (const f of await listYaml(join(root, "rules"))) {
  const m = /^\s*"?id"?\s*:\s*"?([A-Z]{2,6}-[A-Z]{2,6}-\d{3})"?/m.exec(await readFile(f, "utf8"));
  if (m) index.set(m[1], f);
}
let applied = 0;
const problems = [];
for (const [id, patch] of Object.entries(patches)) {
  const file = index.get(id);
  if (!file) {
    problems.push(`${id}: no such rule`);
    continue;
  }
  if (patch.remove === true) {
    await rm(file);
    for (const s of await readdir(join(root, "skills"))) {
      const sp = join(root, "skills", s, "SKILL.md");
      const text = await readFile(sp, "utf8").catch(() => undefined);
      if (text && text.includes(id)) await writeFile(sp, text.replace(new RegExp(`\\s?${id}\\b`, "g"), ""));
    }
    applied += 1;
    continue;
  }
  const rule = parse(await readFile(file, "utf8"));
  for (const [k, v] of Object.entries(patch)) {
    if (!allowed.has(k)) {
      problems.push(`${id}: field ${k} not patchable`);
      continue;
    }
    rule[k] = v;
  }
  await writeFile(file, stringify(rule, { lineWidth: 0 }));
  applied += 1;
}
console.log(`applied ${applied} patches`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
