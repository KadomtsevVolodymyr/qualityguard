import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, writeFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadRules, ingestAgentFindings, computeScore, validateConfig, configSchema, selectRules, activeExceptionFor,
  syncPolicies, diffPolicies, policyStatus, recordReview, planRemediation, applyPlan, rollback, builtinFixers,
  buildTestInventory, runMutationTesting, isTestArtifact, discoverProject, builtinValidators
} from "../src/index.js";
import type { Finding, FingerprintStore, Source } from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const today = new Date("2026-11-30T00:00:00Z");

const sampleFinding = (over: Partial<Finding> = {}): Finding => ({
  fingerprint: "abc", ruleId: "UX-INP-003", skillIds: [], state: "FAIL", severity: "low", remediationRisk: "trivial", confidence: "medium",
  location: { file: "lib/login.dart", line: 11 }, expected: "x", observed: 'Field labeled "Email" does not declare keyboardType (expected emailAddress).',
  evidence: "e", applicability: "a", recommendation: "r", aiAssisted: false, ...over
});

test("ingest verifies quotes, downgrades fabricated evidence, rejects path escape and unknown rules", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const target = resolve(root, "fixtures/flutter-flawed");
  const result = await ingestAgentFindings([
    { ruleId: "UX-INP-001", state: "FAIL", file: "lib/login.dart", line: 11, quote: "TextField(decoration: InputDecoration(labelText: 'Email'))", observed: "no dismissal", evidence: "no unfocus anywhere", confidence: "high", recommendation: "wrap in GestureDetector" },
    { ruleId: "UX-INP-001", state: "FAIL", file: "lib/login.dart", line: 11, quote: "this text does not exist", observed: "fabricated", evidence: "made up evidence", confidence: "high", recommendation: "do something" },
    { ruleId: "UX-INP-001", state: "FAIL", file: "../../etc/passwd", line: 1, quote: "root", observed: "escape attempt", evidence: "escape evidence", confidence: "high", recommendation: "none here" },
    { ruleId: "NOPE-NOP-001", state: "FAIL", file: "lib/login.dart", line: 1, quote: "import", observed: "unknown rule", evidence: "unknown evidence", confidence: "high", recommendation: "none here" }
  ], rules, target);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0]?.aiAssisted, true);
  assert.equal(result.downgraded.length, 1);
  assert.equal(result.downgraded[0]?.state, "UNVERIFIED");
  assert.equal(result.rejected.length, 2);
});

test("scoring never hides critical findings and ignores excepted ones", () => {
  assert.equal(computeScore([]).score, 100);
  assert.ok(computeScore([sampleFinding({ severity: "critical", confidence: "low" })]).score <= 49);
  assert.equal(computeScore([sampleFinding({ severity: "critical", exception: { owner: "o", justification: "j", expires: "2027-01-01" } })]).score, 100);
});

test("config: mandatory exceptions need approval evidence, expired exceptions are flagged, profiles select rules", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const mandatory = rules.find((r) => r.classification === "mandatory");
  assert.ok(mandatory);
  const config = configSchema.parse({ version: 1, audit: { profiles: ["store-apple"] }, exceptions: [
    { ruleId: mandatory.id, justification: "Accepted for the beta build", owner: "team", created: "2026-01-01", expires: "2026-12-31", riskAcceptance: "accepted by lead" },
    { ruleId: "UX-INP-001", justification: "Persistent chat input", owner: "team", created: "2025-01-01", expires: "2025-06-01", riskAcceptance: "accepted" }
  ] });
  const errors = validateConfig(config, rules, today);
  assert.ok(errors.some((e) => e.includes("approvalEvidence")));
  assert.ok(errors.some((e) => e.includes("expired")));
  assert.ok(selectRules(rules, config, []).every((r) => r.id.startsWith("APL-")));
  assert.equal(activeExceptionFor(config, "UX-INP-001", "x", today), undefined);
});

test("policy sync records fingerprints, detects change, and refuses to verify script-rendered or failed pages", async () => {
  const source: Source = { id: "apple-test", title: "t", provider: "apple", url: "https://developer.apple.com/x", category: "policy" };
  const bad: Source = { id: "evil", title: "t", provider: "apple", url: "https://evil.example.com/x", category: "policy" };
  const big = "<html><body>" + "policy text ".repeat(400) + "</body></html>";
  const fetcherOf = (html: string) => async () => ({ status: 200, body: new TextEncoder().encode(html) });
  let store: FingerprintStore = await syncPolicies([source, bad], {}, fetcherOf(big), today, ["apple-test", "evil"]);
  assert.equal(store["evil"]?.history[0]?.status, "blocked-host");
  store = await syncPolicies([source], store, fetcherOf(big + "changed"), today);
  assert.equal(diffPolicies(store).find((d) => d.sourceId === "apple-test")?.change, "changed");
  const reviews = recordReview(store, {}, "apple-test", "reviewer", today);
  assert.equal(policyStatus([source], store, reviews, today, 90)[0]?.state, "verified-current");
  const shell = await syncPolicies([source], {}, fetcherOf("<html><script>x</script></html>"), today);
  assert.throws(() => recordReview(shell, {}, "apple-test", "r", today), /script-rendered/);
  const failed = await syncPolicies([source], {}, async () => ({ status: 404, body: new Uint8Array() }), today);
  assert.throws(() => recordReview(failed, {}, "apple-test", "r", today), /No successful fingerprint/);
  assert.equal(policyStatus([source], {}, {}, today, 90)[0]?.state, "never-reviewed");
});

test("remediation: fixes are minimal, reversible, never touch tests, and respect risk and approval limits", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const dir = await mkdtemp(join(tmpdir(), "qg-fix-"));
  await cp(resolve(root, "fixtures/flutter-flawed"), dir, { recursive: true });
  const read = (f: string) => readFile(join(dir, f), "utf8");
  const before = await read("lib/login.dart");
  const items = await planRemediation([sampleFinding()], rules, builtinFixers, read, { maxRisk: "low" });
  assert.equal(items[0]?.decision, "propose");
  const record = await applyPlan(dir, items, today);
  const after = await read("lib/login.dart");
  assert.ok(after.includes("keyboardType: TextInputType.emailAddress"));
  assert.equal(after.split("\n").length, before.split("\n").length);
  const changes = await readdir(join(dir, ".qualityguard/changes"));
  const recordFile = join(dir, ".qualityguard/changes", changes[0] as string);
  await writeFile(join(dir, "lib/other.dart"), "untouched");
  const restored = await rollback(dir, recordFile);
  assert.deepEqual(restored.restored, ["lib/login.dart"]);
  assert.equal(await read("lib/login.dart"), before);
  assert.equal(await read("lib/other.dart"), "untouched");
  assert.equal(record.files.length, 1);
  const none = await planRemediation([sampleFinding({ ruleId: "SEC-API-001" })], rules, builtinFixers, read, { maxRisk: "low" });
  assert.notEqual(none[0]?.decision, "propose");
  assert.equal(isTestArtifact("test/widget_test.dart"), true);
  assert.equal(isTestArtifact("lib/login.dart"), false);
});

test("test inventory measures weak tests; mutation testing separates strong from weak suites and leaves target untouched", async () => {
  const weak = await buildTestInventory(resolve(root, "fixtures/tests/js-weak"));
  assert.equal(weak.totals["skipped"], 1);
  assert.ok((weak.totals["testsWithoutAssertions"] ?? 0) >= 2);
  const good = await runMutationTesting({ target: resolve(root, "fixtures/tests/js-good"), command: "node --test", allowExecute: true, maxMutants: 10 });
  const bad = await runMutationTesting({ target: resolve(root, "fixtures/tests/js-weak"), command: "node --test", allowExecute: true, maxMutants: 10 });
  assert.ok((good.score ?? 0) > (bad.score ?? 100));
  assert.equal(bad.killed, 0);
  assert.match(await readFile(resolve(root, "fixtures/tests/js-good/pricing.js"), "utf8"), /price < 0/);
  await assert.rejects(runMutationTesting({ target: root, command: "true", allowExecute: false }), /explicitly/);
});

test("every registered validator maps to a rule that declares a static validator", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const byId = new Map(rules.map((r) => [r.id, r]));
  for (const v of builtinValidators) {
    const rule = byId.get(v.ruleId);
    assert.ok(rule, `${v.ruleId} missing`);
    assert.equal(rule.implementationStatus, "static-validator", v.ruleId);
    assert.ok(rule.verificationMethods.includes("static"), v.ruleId);
  }
  void discoverProject;
});
