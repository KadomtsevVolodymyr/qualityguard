import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverProject } from "../src/index.js";
import type { ValidatorContext, ValidatorHit } from "../src/validators/types.js";
import { serverValidators } from "../src/validators/server-index.js";

const fixtures = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..", "fixtures/validators/server");

async function runAll(dir: string): Promise<Array<{ ruleId: string; file: string; line: number | undefined; hit: ValidatorHit }>> {
  const manifest = await discoverProject(dir);
  assert.ok(manifest.sourceFiles.length > 0, "fixture directory is empty");
  const context: ValidatorContext = {
    manifest,
    readFile: (relativePath) => readFile(join(dir, relativePath), "utf8")
  };
  const results: Array<{ ruleId: string; file: string; line: number | undefined; hit: ValidatorHit }> = [];
  for (const validator of serverValidators) {
    if (!validator.supports(manifest)) continue;
    for (const hit of await validator.run(context)) {
      results.push({ ruleId: validator.ruleId, file: hit.location.file, line: hit.location.line, hit });
    }
  }
  return results.sort((a, b) => `${a.file}:${a.line}:${a.ruleId}`.localeCompare(`${b.file}:${b.line}:${b.ruleId}`));
}

const expectedPositives = [
  "SEC-SCR-001 src/secrets.ts:1",
  "SEC-SCR-001 src/secrets.ts:2",
  "SEC-SCR-001 src/secrets.ts:3",
  "SEC-SCR-001 src/secrets.ts:4",
  "SEC-SCR-001 src/secrets.ts:5",
  "SEC-SCR-002 .env:1",
  "PRD-DBG-001 deploy/.env.production:1",
  "SEC-WEB-005 src/cors.ts:3",
  "SEC-WEB-005 src/cors.ts:6",
  "SES-LIF-001 src/cookies.ts:2",
  "SES-LIF-001 src/cookies.ts:3",
  "SES-LIF-001 src/cookies.ts:6",
  "SEC-WEB-001 src/html.ts:2",
  "SEC-WEB-002 src/html.ts:7",
  "SEC-INJ-006 src/eval.ts:2",
  "SEC-INJ-006 src/eval.ts:4",
  "SEC-WEB-007 src/app.ts:2",
  "SEC-INJ-001 src/sql.ts:2",
  "SEC-INJ-001 src/sql.ts:5",
  "SES-LIF-007 src/jwt.ts:3",
  "SES-LIF-007 src/jwt.ts:6",
  "SES-LIF-007 src/verify.py:2",
  "AUT-PWD-001 src/hash.ts:3",
  "SEC-TLS-003 src/tls.ts:2",
  "SEC-TLS-003 src/tls.ts:3",
  "SEC-TLS-003 src/fetch.py:2",
  "INF-DOC-002 Dockerfile:1",
  "INF-DOC-002 Dockerfile:3",
  "INF-DOC-001 Dockerfile:8",
  "INF-DOC-005 Dockerfile:4",
  "INF-DOC-005 Dockerfile:5",
  "INF-DOC-005 Dockerfile:6",
  "INF-DOC-005 Dockerfile:7",
  "CI-GHA-002 .github/workflows/ci.yml:5",
  "CI-GHA-003 .github/workflows/ci.yml:12",
  "CI-GHA-001 .github/workflows/ci.yml:13",
  "CI-GHA-005 .github/workflows/ci.yml:14",
  "INF-KUB-003 k8s/deployment.yaml:12",
  "INF-KUB-003 k8s/deployment.yaml:13",
  "INF-KUB-003 k8s/deployment.yaml:14",
  "INF-IAC-003 infra/main.tf:3",
  "INF-IAC-003 infra/main.tf:7",
  "INF-IAC-003 infra/main.tf:8",
  "PRD-DBG-001 config/production.py:1"
];

test("every server validator has a positive fixture that triggers it", async () => {
  const results = await runAll(join(fixtures, "positive"));
  const fired = new Set(results.map((r) => r.ruleId));
  for (const validator of serverValidators) {
    assert.ok(fired.has(validator.ruleId), `no positive hit for ${validator.ruleId}`);
  }
});

test("positive fixtures produce exactly the expected rule, file and line hits", async () => {
  const results = await runAll(join(fixtures, "positive"));
  const actual = results.map((r) => `${r.ruleId} ${r.file}:${r.line}`).sort();
  assert.deepEqual(actual, [...expectedPositives].sort());
});

test("positive hits carry a location, evidence and confidence", async () => {
  const results = await runAll(join(fixtures, "positive"));
  for (const result of results) {
    assert.ok(result.hit.location.file.length > 0);
    assert.ok(typeof result.line === "number" && result.line > 0);
    assert.ok(result.hit.evidence.includes(`${result.file}:${result.line}`));
    assert.ok(["high", "medium"].includes(result.hit.confidence));
  }
});

test("secret values are never printed in observed text or evidence", async () => {
  const secrets = ["AKIAQ7PXM3TZ8WB5LKRJ", "9fA3kQp7LmZx2RtVb8NcYh4W", "R4tQ9wE2yU7iO1pA6sD3fG8hJ5kL0zX2cV7b", "q8Zk2Lm9Xr4Tv7Bn1Wc6", "hunter2prod", "abc123secretvalue", "supersecret", "sk_live_"];
  const results = await runAll(join(fixtures, "positive"));
  for (const result of results) {
    const text = `${result.hit.observed} ${result.hit.evidence}`;
    for (const secret of secrets) assert.ok(!text.includes(secret), `${result.ruleId} leaks a secret value`);
  }
});

test("negative fixtures produce zero hits", async () => {
  const results = await runAll(join(fixtures, "negative"));
  assert.deepEqual(
    results.map((r) => `${r.ruleId} ${r.file}:${r.line}`),
    []
  );
});
