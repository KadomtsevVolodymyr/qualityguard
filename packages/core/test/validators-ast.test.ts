import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverProject, loadAdapters, loadRules, adapterCapabilityReport, builtinValidators } from "../src/index.js";
import type { ValidatorContext } from "../src/validators/types.js";
import { astValidators } from "../src/validators/ast-index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const fixtures = join(root, "fixtures/validators/ast");

async function runAll(dir: string): Promise<string[]> {
  const manifest = await discoverProject(dir);
  assert.ok(manifest.sourceFiles.length > 0, "fixture directory is empty");
  const context: ValidatorContext = { manifest, readFile: (relativePath) => readFile(join(dir, relativePath), "utf8") };
  const results: string[] = [];
  for (const validator of astValidators) {
    if (!validator.supports(manifest)) continue;
    for (const hit of await validator.run(context)) {
      assert.ok(hit.evidence.length > 0 && hit.observed.length > 0);
      results.push(`${validator.ruleId} ${hit.location.file}:${hit.location.line}`);
    }
  }
  return results.sort();
}

const expectedPositives = [
  "SEC-API-001 src/server.ts:7",
  "SES-LIF-004 src/server.ts:8",
  "SES-LIF-004 src/server.ts:9",
  "OBS-LOG-002 src/server.ts:10",
  "OBS-LOG-002 src/server.ts:11",
  "BE-TMO-001 src/server.ts:16",
  "BE-TMO-001 src/server.ts:17",
  "BE-TMO-001 src/server.ts:18",
  "BE-TMO-001 src/server.ts:19",
  "BE-ERR-003 src/server.ts:22",
  "BE-ERR-003 src/server.ts:23",
  "BE-TMO-001 src/server.ts:23",
  "AUT-MFA-003 src/server.ts:27",
  "SEC-API-004 src/server.ts:31",
  "SEC-API-004 src/server.ts:38",
  "MEM-LCY-004 src/web.tsx:5",
  "MEM-LCY-004 src/web.tsx:8",
  "SEC-STO-006 src/web.tsx:11",
  "SEC-STO-006 src/web.tsx:12",
  "ACC-SRD-007 src/web.tsx:15",
  "ACC-SRD-003 src/web.tsx:16",
  "ACC-SRD-007 src/web.tsx:17"
].sort();

test("AST validators report the exact expected (rule, file, line) set on positive fixtures", async () => {
  assert.deepEqual(await runAll(join(fixtures, "positive")), expectedPositives);
});

test("AST validators report nothing on valid equivalents", async () => {
  assert.deepEqual(await runAll(join(fixtures, "negative")), []);
});

test("AST validators declare ast parsing and unique rule ids", () => {
  const ids = astValidators.map((v) => v.ruleId);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(astValidators.every((v) => v.parsing === "ast"));
  const astSet = new Set(astValidators);
  const existing = new Set(builtinValidators.filter((v) => !astSet.has(v)).map((v) => v.ruleId));
  assert.deepEqual(ids.filter((id) => existing.has(id)), []);
});

test("catalog marks AST rules as static-validator and adapters are honest", async () => {
  const { rules } = await loadRules(join(root, "rules"));
  for (const id of astValidators.map((v) => v.ruleId)) {
    const rule = rules.find((r) => r.id === id);
    assert.ok(rule, `${id} missing`);
    assert.equal(rule.implementationStatus, "static-validator", id);
    assert.ok(rule.verificationMethods.includes("static"), id);
  }
  const validators = [...builtinValidators, ...astValidators];
  const { adapters, errors } = await loadAdapters(join(root, "adapters"), new Set(validators.map((v) => v.ruleId)), { validators, rules });
  assert.deepEqual(errors, []);
  const report = adapterCapabilityReport(adapters, validators, rules);
  const byName = new Map(report.map((r) => [r.name, r]));
  assert.equal(byName.get("react")?.parsing, "ast");
  assert.equal(byName.get("nodejs")?.parsing, "ast");
  assert.equal(byName.get("flutter")?.parsing, "structured");
  assert.equal(byName.get("docker")?.parsing, "pattern");
  assert.equal(byName.get("go")?.documentationOnly, true);
  assert.equal(byName.get("go")?.parsing, "none");
  for (const entry of report) assert.equal(entry.documentationOnly, entry.executableValidators === 0);
  for (const adapter of adapters) {
    assert.deepEqual([...adapter.capabilities.staticValidators].sort(), byName.get(adapter.name)?.ruleIds);
  }
});
