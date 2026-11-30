import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { isTestArtifact, baselineFilePattern, testFilePattern } from "./test-inventory.js";
import type { Finding } from "./finding.js";
import { fingerprintOf } from "./finding.js";
import type { Rule } from "./rule-schema.js";

const run = promisify(execFile);

export interface Justification {
  file: string;
  reason: string;
  evidence: string;
  kind?: "requirements-changed" | "expectation-incorrect" | "maintainability" | "baseline-reviewed";
}

export interface IntegrityViolation {
  ruleId: "TQA-INT-001" | "TQA-INT-002" | "TQA-INT-003" | "TQA-INT-004" | "TQA-INT-005" | "TQA-INT-006" | "TQA-INT-007" | "TQA-INT-008";
  file: string;
  line?: number;
  kind: string;
  detail: string;
  justified: boolean;
  justification?: Justification;
}

export interface IntegrityReport {
  base: string;
  changedTestFiles: string[];
  changedProductionFiles: string[];
  violations: IntegrityViolation[];
  unjustified: number;
  note: string;
}

interface FileDiff {
  path: string;
  status: "A" | "M" | "D";
  removed: Array<{ n: number; text: string }>;
  added: Array<{ n: number; text: string }>;
}

const testStart = /^\s*(test|testWidgets|it|describe|group)\s*(\.\w+)?\s*\(|^\s*(func test\w+|def test_\w+|@Test\b)/;
const skipMarker = /\b(xit|xtest|xdescribe|(it|test|describe)\.skip|skip\s*:\s*(true|['"])|@Skip|@Disabled|@Ignore|pytest\.mark\.skip|t\.Skip\(|XCTSkip|fit|fdescribe|(it|test|describe)\.only)\b/;
const assertionLine = /\b(expect|expectLater|assert\w*|verify|XCTAssert\w*|toBe\w*|toEqual|toHaveBeenCalled\w*|toMatch\w*|should|require)\b/;
const looseMatcher = /\b(toBeDefined|toBeTruthy|toBeFalsy|toBeNull|isNotNull|anything|isA<|any\(\)|expect\.anything|not\.toBeNull|toBeInstanceOf|assertTrue\(true\)|assert True)\b/;
const timeoutNumber = /(timeout\s*[:=(]\s*|setTimeout\(\s*|Duration\(\s*(seconds|milliseconds)\s*:\s*|waitFor\w*\(\s*[^,)]*,\s*|sleep\()\s*([0-9_.]+)/i;
const coverageThreshold = /(coverageThreshold|fail_under|min[_-]?coverage|--cov-fail-under|threshold|target)[^0-9\n]{0,40}([0-9]{1,3})/i;
const coverageExclusion = /(coveragePathIgnorePatterns|collectCoverageFrom|istanbul ignore|pragma: no cover|coverage:ignore|c8 ignore|\bexclude\b.*cover|omit\s*=)/i;
const ciGuard = /(if:\s*false|continue-on-error:\s*true|\|\|\s*true\b|--passWithNoTests|-DskipTests|-Dmaven\.test\.skip|skip[_-]?tests)/i;
const testBypass = /(NODE_ENV\s*[!=]==?\s*['"]test['"]|process\.env\.TEST_MODE|isTestEnvironment|kIsTest|BuildConfig\.IS_TEST)/;

function parseDiff(text: string): FileDiff[] {
  const files: FileDiff[] = [];
  let cur: FileDiff | undefined;
  let oldN = 0;
  let newN = 0;
  for (const line of text.split("\n")) {
    if (line.startsWith("diff --git")) {
      const m = /diff --git a\/(.*) b\/(.*)$/.exec(line);
      cur = { path: m?.[2] ?? m?.[1] ?? "", status: "M", removed: [], added: [] };
      files.push(cur);
    } else if (!cur) continue;
    else if (line.startsWith("new file mode")) cur.status = "A";
    else if (line.startsWith("deleted file mode")) cur.status = "D";
    else if (line.startsWith("@@")) {
      const m = /@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(line);
      oldN = Number(m?.[1] ?? 0);
      newN = Number(m?.[2] ?? 0);
    } else if (line.startsWith("+") && !line.startsWith("+++")) {
      cur.added.push({ n: newN, text: line.slice(1) });
      newN += 1;
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      cur.removed.push({ n: oldN, text: line.slice(1) });
      oldN += 1;
    } else if (!line.startsWith("\\")) {
      oldN += 1;
      newN += 1;
    }
  }
  return files;
}

const count = (lines: Array<{ text: string }>, re: RegExp) => lines.filter((l) => re.test(l.text)).length;
const num = (re: RegExp, s: string) => {
  const m = re.exec(s);
  return m ? Number(String(m[m.length - 1]).replace(/_/g, "")) : undefined;
};

export function analyzeDiff(diffText: string, justifications: readonly Justification[] = [], base = "HEAD"): IntegrityReport {
  const diffs = parseDiff(diffText);
  const violations: IntegrityViolation[] = [];
  const push = (v: Omit<IntegrityViolation, "justified">) => {
    const j = justifications.find((x) => x.file === v.file || x.file === "*");
    violations.push({ ...v, justified: Boolean(j?.evidence && j.reason), ...(j ? { justification: j } : {}) });
  };
  const changedTests = diffs.filter((d) => isTestArtifact(d.path));
  const changedProd = diffs.filter((d) => !isTestArtifact(d.path));
  for (const d of changedTests) {
    if (baselineFilePattern.test(d.path)) {
      push({ ruleId: "TQA-INT-003", file: d.path, kind: "baseline-changed", detail: `${d.status === "D" ? "deleted" : d.status === "A" ? "added" : "modified"} golden or snapshot baseline; requires inspected visual diff and justification` });
      continue;
    }
    if (d.status === "D") {
      push({ ruleId: "TQA-INT-001", file: d.path, kind: "test-file-deleted", detail: "test file deleted" });
      continue;
    }
    const removedTests = count(d.removed, testStart);
    const addedTests = count(d.added, testStart);
    if (removedTests > addedTests) push({ ruleId: "TQA-INT-001", file: d.path, kind: "tests-removed", detail: `${removedTests - addedTests} test case(s) removed with no replacement` });
    const addedSkips = count(d.added, skipMarker) - count(d.removed, skipMarker);
    if (addedSkips > 0) {
      const first = d.added.find((l) => skipMarker.test(l.text));
      push({ ruleId: "TQA-INT-001", file: d.path, ...(first ? { line: first.n } : {}), kind: "skip-or-focus-added", detail: "skip, disable or focus marker added" });
    }
    const removedAsserts = count(d.removed, assertionLine);
    const addedAsserts = count(d.added, assertionLine);
    if (removedAsserts > addedAsserts && removedTests <= addedTests) push({ ruleId: "TQA-INT-002", file: d.path, kind: "assertions-removed", detail: `${removedAsserts - addedAsserts} assertion(s) removed` });
    const loosened = d.added.find((l) => looseMatcher.test(l.text) && !d.removed.some((r) => looseMatcher.test(r.text)));
    if (loosened && d.removed.some((r) => assertionLine.test(r.text))) push({ ruleId: "TQA-INT-002", file: d.path, line: loosened.n, kind: "assertion-loosened", detail: "a specific assertion was replaced by a weaker matcher" });
    const changedExpectations = d.removed.filter((r) => assertionLine.test(r.text)).filter((r) => d.added.some((a) => assertionLine.test(a.text) && a.text.replace(/['"\d.\-]+/g, "") === r.text.replace(/['"\d.\-]+/g, "") && a.text !== r.text));
    if (changedExpectations.length > 0 && changedProd.length === 0) push({ ruleId: "TQA-INT-002", file: d.path, kind: "expected-values-changed-without-production-change", detail: `${changedExpectations.length} expected value(s) changed while no production file changed` });
    for (const a of d.added) {
      const r = d.removed.find((x) => timeoutNumber.test(x.text) && timeoutNumber.test(a.text) && x.text.replace(/[0-9_.]+/g, "#") === a.text.replace(/[0-9_.]+/g, "#"));
      if (r) {
        const before = num(timeoutNumber, r.text);
        const after = num(timeoutNumber, a.text);
        if (before !== undefined && after !== undefined && after > before) push({ ruleId: "TQA-INT-004", file: d.path, line: a.n, kind: "timeout-raised", detail: `timeout raised from ${before} to ${after}` });
      }
    }
    const newDelay = d.added.find((l) => /(Future\.delayed|sleep\(|waitForTimeout\(|Thread\.sleep|time\.sleep)/.test(l.text));
    if (newDelay && count(d.added, /(Future\.delayed|sleep\(|waitForTimeout\(|Thread\.sleep|time\.sleep)/) > count(d.removed, /(Future\.delayed|sleep\(|waitForTimeout\(|Thread\.sleep|time\.sleep)/)) push({ ruleId: "TQA-INT-004", file: d.path, line: newDelay.n, kind: "arbitrary-delay-added", detail: "arbitrary delay added to a test" });
    const mockAdded = count(d.added, /\b(jest\.mock|vi\.mock|when\(|mockito|@patch|stub\()/) - count(d.removed, /\b(jest\.mock|vi\.mock|when\(|mockito|@patch|stub\()/);
    if (mockAdded >= 3 && changedProd.length > 0) push({ ruleId: "TQA-INT-007", file: d.path, kind: "mocks-added-alongside-production-change", detail: `${mockAdded} mocks added in the same change as production code; confirm they do not replace broken behavior` });
  }
  for (const d of diffs) {
    for (const a of d.added) {
      const r = d.removed.find((x) => coverageThreshold.test(x.text) && coverageThreshold.test(a.text) && x.text.replace(/[0-9]+/g, "#") === a.text.replace(/[0-9]+/g, "#"));
      if (r) {
        const before = num(coverageThreshold, r.text);
        const after = num(coverageThreshold, a.text);
        if (before !== undefined && after !== undefined && after < before) push({ ruleId: "TQA-INT-005", file: d.path, line: a.n, kind: "coverage-threshold-lowered", detail: `threshold lowered from ${before} to ${after}` });
      }
      if (coverageExclusion.test(a.text) && !d.removed.some((x) => x.text.trim() === a.text.trim())) push({ ruleId: "TQA-INT-006", file: d.path, line: a.n, kind: "coverage-exclusion-added", detail: "coverage exclusion or ignore marker added" });
      if (/(\.github\/workflows\/|\.gitlab-ci|Jenkinsfile|package\.json|pom\.xml|build\.gradle)/.test(d.path) && ciGuard.test(a.text) && !testFilePattern.test(d.path)) push({ ruleId: "TQA-INT-008", file: d.path, line: a.n, kind: "test-gate-weakened", detail: "test step can no longer fail the pipeline or is disabled" });
      if (!isTestArtifact(d.path) && testBypass.test(a.text)) push({ ruleId: "TQA-INT-007", file: d.path, line: a.n, kind: "test-only-bypass-in-production", detail: "production code branches on a test flag" });
    }
  }
  const unjustified = violations.filter((v) => !v.justified).length;
  return {
    base,
    changedTestFiles: changedTests.map((d) => d.path),
    changedProductionFiles: changedProd.map((d) => d.path),
    violations,
    unjustified,
    note: "Heuristic diff analysis. A justified violation names the evidence (changed requirement, demonstrably wrong expectation, reviewed visual diff); it stays visible in the report."
  };
}

const safeRef = /^[A-Za-z0-9_][A-Za-z0-9._\/~^@{}:-]*$/;

export function assertSafeRef(ref: string): string {
  if (!safeRef.test(ref)) throw new Error(`Unsafe git reference: ${ref}`);
  return ref;
}

export async function defaultBase(root: string): Promise<{ base: string; mergeBase: boolean }> {
  const git = (args: string[]) => run("git", ["-C", root, ...args]).then((r) => r.stdout.trim());
  for (const candidate of ["origin/HEAD", "origin/main", "origin/master", "main", "master"]) {
    try {
      const mb = await git(["merge-base", "HEAD", candidate]);
      const head = await git(["rev-parse", "HEAD"]);
      if (mb && mb !== head) return { base: mb, mergeBase: true };
    } catch {
      void 0;
    }
  }
  return { base: "HEAD", mergeBase: false };
}

export async function checkTestIntegrity(root: string, base = "HEAD", justifications: readonly Justification[] = []): Promise<IntegrityReport> {
  assertSafeRef(base);
  const git = (args: string[]) => run("git", ["-C", root, "-c", "core.quotepath=false", ...args], { maxBuffer: 64 * 1024 * 1024 }).then((r) => r.stdout);
  const tracked = await git(["diff", "--no-renames", "--no-color", "--unified=2", base, "--"]);
  const untracked = (await git(["ls-files", "--others", "--exclude-standard"])).split("\n").filter(Boolean);
  let synthetic = "";
  for (const f of untracked) {
    synthetic += `diff --git a/${f} b/${f}\nnew file mode 100644\n@@ -0,0 +1 @@\n+(untracked)\n`;
  }
  return analyzeDiff(tracked + synthetic, justifications, base);
}

export function integrityFindings(report: IntegrityReport, rules: readonly Rule[]): Finding[] {
  const byId = new Map(rules.map((r) => [r.id, r]));
  return report.violations
    .filter((v) => !v.justified)
    .flatMap((v) => {
      const rule = byId.get(v.ruleId);
      if (!rule) return [];
      const location = { file: v.file, ...(v.line ? { line: v.line } : {}) };
      return [{
        fingerprint: fingerprintOf(rule.id, location, v.kind),
        ruleId: rule.id,
        skillIds: ["test-quality-audit"],
        state: "FAIL" as const,
        severity: rule.severity,
        remediationRisk: rule.fixRisk,
        confidence: "high" as const,
        location,
        expected: rule.acceptanceCriteria[0] ?? rule.intent,
        observed: v.detail,
        evidence: `${v.kind} in diff against ${report.base}`,
        applicability: "test files changed in the audited diff",
        recommendation: "Investigate the production behavior and the validity of the expectation first; keep the original protection or record a justification with evidence (policies/test-integrity-policy.md).",
        aiAssisted: false
      }];
    });
}

export function integrityHash(report: IntegrityReport): string {
  return createHash("sha256").update(JSON.stringify(report.violations.map((v) => [v.ruleId, v.file, v.kind, v.line]))).digest("hex").slice(0, 12);
}
