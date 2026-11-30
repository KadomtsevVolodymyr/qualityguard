import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parse, stringify } from "yaml";

const root = resolve(new URL("..", import.meta.url).pathname);
const edits = JSON.parse(await readFile(resolve(process.argv[2]), "utf8"));

async function walk(dir, out) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (/\.ya?ml$/.test(e.name)) out.push(p);
  }
}
const files = [];
await walk(join(root, "rules"), files);
const index = new Map();
for (const f of files) {
  const m = /^\s*"?id"?\s*:\s*"?([A-Z]{2,6}-[A-Z]{2,6}-\d{3})"?/m.exec(await readFile(f, "utf8"));
  if (m) index.set(m[1], f);
}
let n = 0;
for (const [id, e] of Object.entries(edits)) {
  const f = index.get(id);
  if (!f) {
    console.error(`unknown ${id}`);
    process.exitCode = 1;
    continue;
  }
  const rule = parse(await readFile(f, "utf8"));
  const add = (list, items) => {
    for (const i of items ?? []) if (!list.includes(i)) list.push(i);
  };
  if (e.validEquivalents) add((rule.audit.validEquivalents ??= []), e.validEquivalents);
  if (e.procedure) add(rule.audit.procedure, e.procedure);
  if (e.failSignalsAppend) add(rule.audit.failSignals, e.failSignalsAppend);
  if (e.agentConditions) add((rule.agentConditions ??= []), e.agentConditions);
  if (e.exceptions) add((rule.exceptions ??= []), e.exceptions);
  for (const k of ["severity", "classification", "implementationStatus"]) if (e[k]) rule[k] = e[k];
  if (e.mode) rule.audit.mode = e.mode;
  if (e.manualEvidence) rule.audit.manualEvidence = e.manualEvidence;
  if (e.dependsOn) add((rule.dependsOn ??= []), e.dependsOn);
  await writeFile(f, stringify(rule, { lineWidth: 0 }));
  n += 1;
}
console.log(`refined ${n} rules`);
