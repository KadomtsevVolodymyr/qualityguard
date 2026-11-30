import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { discoverProject } from "./discovery.js";
import { createBoundedReader, type ScanSettings } from "./scan.js";

const run = promisify(execFile);

export const testFilePattern = /(^|\/)(test|tests|__tests__|integration_test|e2e|spec|androidTest|UITests?)\/|(_test\.(dart|go|py)|\.test\.[jt]sx?|\.spec\.[jt]sx?|test_[^/]*\.py|Tests?\.(swift|kt|java)|_spec\.rb)$/;
export const baselineFilePattern = /(\.golden\.png|\/goldens?\/|__snapshots__\/|\.snap$|\.approved\.)/;

export function isTestArtifact(path: string): boolean {
  return testFilePattern.test(path) || baselineFilePattern.test(path);
}

export type TestType = "unit" | "widget-component" | "golden" | "snapshot" | "integration" | "e2e" | "api" | "database" | "other";

export interface TestFileMetrics {
  file: string;
  types: TestType[];
  tests: number;
  assertions: number;
  testsWithoutAssertions: number;
  mockReferences: number;
  skipped: number;
  focused: number;
  hardcodedDelays: number;
  unseededRandomness: number;
  snapshots: number;
  goldens: number;
}

export interface TestInventory {
  frameworks: string[];
  files: TestFileMetrics[];
  totals: Record<string, number>;
  byType: Record<string, number>;
  churn: { available: boolean; testOnlyChangeFiles: Array<{ file: string; commitsTestOnly: number }> };
  notes: string[];
}

const frameworkSignals: Array<[string, RegExp]> = [
  ["flutter_test", /flutter_test/],
  ["integration_test", /integration_test/],
  ["mocktail", /mocktail/],
  ["mockito", /mockito/],
  ["jest", /\bjest\b/],
  ["vitest", /\bvitest\b/],
  ["testing-library", /@testing-library/],
  ["playwright", /playwright/],
  ["cypress", /cypress/],
  ["pytest", /pytest/],
  ["XCTest", /XCTest/],
  ["junit", /org\.junit|junit/i],
  ["espresso", /espresso/i],
  ["go-testing", /"testing"|\*testing\.T/],
  ["rspec", /rspec/i]
];

const testStart = /\b(test|testWidgets|it|func test\w*|def test_\w+|@Test|Test\w*\(t \*testing\.T\))\b\s*[(\s]/g;
const assertion = /\b(expect|expectLater|assert\w*|verify|verifyNever|XCTAssert\w*|should|toBe|toEqual|toMatch\w*|require|t\.(Error|Fatal)f?|self\.assert\w*|check|matchesGoldenFile|toHaveBeenCalled\w*)\b\s*[(.]/g;

function countMatches(text: string, re: RegExp): number {
  return [...text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`))].length;
}

export function measureTestFile(file: string, text: string): TestFileMetrics {
  const starts = [...text.matchAll(testStart)].map((m) => m.index ?? 0);
  let testsWithoutAssertions = 0;
  starts.forEach((start, i) => {
    const chunk = text.slice(start, starts[i + 1] ?? text.length);
    if (countMatches(chunk, assertion) === 0) testsWithoutAssertions += 1;
  });
  const types = new Set<TestType>();
  if (/integration_test\/|\/e2e\/|playwright|cypress|XCUITest|androidTest/.test(file + text.slice(0, 4000))) types.add(/e2e|playwright|cypress|XCUITest/.test(file + text.slice(0, 4000)) ? "e2e" : "integration");
  if (/testWidgets|render\(|mount\(|screen\.|ComposeTestRule|ViewInspector/.test(text)) types.add("widget-component");
  if (/matchesGoldenFile|toMatchImageSnapshot|golden/.test(text)) types.add("golden");
  if (/toMatchSnapshot|toMatchInlineSnapshot|assertSnapshot/.test(text)) types.add("snapshot");
  if (/supertest|request\(app\)|http\.(get|post)|TestClient|MockMvc|httptest/.test(text)) types.add("api");
  if (/pg\.|sqlite|testcontainers|prisma|migrat/i.test(text) && /\b(INSERT|SELECT|query)\b/i.test(text)) types.add("database");
  if (types.size === 0) types.add("unit");
  return {
    file,
    types: [...types],
    tests: starts.length,
    assertions: countMatches(text, assertion),
    testsWithoutAssertions,
    mockReferences: countMatches(text, /\b(mock|Mock|when\(|jest\.fn|vi\.fn|jest\.mock|vi\.mock|patch\(|Mockito|mocktail|@patch|stub\()/),
    skipped: countMatches(text, /\b(xit|xtest|xdescribe|it\.skip|test\.skip|describe\.skip|skip\s*:\s*(true|['"])|@Skip|@Disabled|@Ignore|pytest\.mark\.skip|t\.Skip\(|XCTSkip)/),
    focused: countMatches(text, /\b(fit|fdescribe|it\.only|test\.only|describe\.only|focus\s*:\s*true)\b/),
    hardcodedDelays: countMatches(text, /(Future\.delayed|sleep\(|setTimeout\(|waitForTimeout\(|Thread\.sleep|time\.sleep|Task\.sleep|pumpAndSettle\(\s*const Duration)/),
    unseededRandomness: countMatches(text, /(Random\(\)|Math\.random|random\.random\(|rand\.Intn|Date\.now\(\)|DateTime\.now\(\)|new Date\(\))/),
    snapshots: countMatches(text, /toMatchSnapshot|toMatchInlineSnapshot|assertSnapshot/),
    goldens: countMatches(text, /matchesGoldenFile|toMatchImageSnapshot/)
  };
}

async function churn(root: string): Promise<TestInventory["churn"]> {
  try {
    const { stdout } = await run("git", ["-C", root, "log", "--name-only", "--pretty=format:@@%H", "-n", "300"], { maxBuffer: 20 * 1024 * 1024 });
    const counts = new Map<string, number>();
    for (const commit of stdout.split("@@").slice(1)) {
      const files = commit.split("\n").slice(1).filter(Boolean);
      if (files.length === 0 || !files.some(isTestArtifact)) continue;
      if (files.every(isTestArtifact)) for (const f of files) counts.set(f, (counts.get(f) ?? 0) + 1);
    }
    return { available: true, testOnlyChangeFiles: [...counts.entries()].filter(([, n]) => n >= 3).map(([file, commitsTestOnly]) => ({ file, commitsTestOnly })).sort((a, b) => b.commitsTestOnly - a.commitsTestOnly).slice(0, 20) };
  } catch {
    return { available: false, testOnlyChangeFiles: [] };
  }
}

export async function buildTestInventory(root: string, scan: ScanSettings = {}): Promise<TestInventory> {
  const manifest = await discoverProject(root, scan);
  const candidates = manifest.sourceFiles.filter((f) => testFilePattern.test(f) && /\.(dart|[jt]sx?|py|swift|kt|java|go|rb)$/.test(f));
  const files: TestFileMetrics[] = [];
  const frameworks = new Set<string>();
  const reader = createBoundedReader(root, scan.limits);
  for (const file of candidates) {
    const text = await reader.read(file).catch(() => "");
    files.push(measureTestFile(file, text));
    for (const [name, re] of frameworkSignals) if (re.test(text)) frameworks.add(name);
  }
  for (const f of ["pubspec.yaml", "package.json", "requirements.txt", "pyproject.toml", "build.gradle", "Gemfile"]) {
    const text = await readFile(join(root, f), "utf8").catch(() => "");
    for (const [name, re] of frameworkSignals) if (text && re.test(text)) frameworks.add(name);
  }
  const sum = (pick: (m: TestFileMetrics) => number) => files.reduce((s, m) => s + pick(m), 0);
  const byType: Record<string, number> = {};
  for (const m of files) for (const t of m.types) byType[t] = (byType[t] ?? 0) + m.tests;
  return {
    frameworks: [...frameworks].sort(),
    files,
    totals: {
      testFiles: files.length,
      tests: sum((m) => m.tests),
      assertions: sum((m) => m.assertions),
      testsWithoutAssertions: sum((m) => m.testsWithoutAssertions),
      mockReferences: sum((m) => m.mockReferences),
      skipped: sum((m) => m.skipped),
      focused: sum((m) => m.focused),
      hardcodedDelays: sum((m) => m.hardcodedDelays),
      unseededRandomness: sum((m) => m.unseededRandomness),
      snapshots: sum((m) => m.snapshots),
      goldens: sum((m) => m.goldens)
    },
    byType,
    churn: await churn(root),
    notes: ["All numbers are measured by static pattern counting, not by executing tests. Counts are heuristics: per-test assertion attribution is approximate. Coverage and pass/fail results are not collected here."]
  };
}
