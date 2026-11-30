import { spawn } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discoverProject } from "./discovery.js";
import type { ScanSettings } from "./scan.js";
import { isTestArtifact } from "./test-inventory.js";

export interface MutationOptions {
  target: string;
  command: string;
  allowExecute: boolean;
  maxMutants?: number;
  timeoutMs?: number;
  files?: string[];
  scan?: ScanSettings;
}

export interface MutantResult {
  file: string;
  line: number;
  operator: string;
  outcome: "killed" | "survived" | "timeout";
}

export interface MutationReport {
  measured: true;
  baselinePassed: boolean;
  total: number;
  killed: number;
  survived: number;
  score: number | null;
  mutants: MutantResult[];
  note: string;
}

const operators: Array<[string, RegExp, string]> = [
  ["=== to !==", /===/, "!=="],
  ["== to !=", /(?<![=!<>])==(?!=)/, "!="],
  [">= to <", />=/, "<"],
  ["<= to >", /<=/, ">"],
  ["> to >=", /(?<![=\-<>])>(?![=>])/, ">="],
  ["< to <=", /(?<![=<>\-])<(?![=<])/, "<="],
  ["&& to ||", /&&/, "||"],
  ["true to false", /\btrue\b/, "false"],
  ["+ to -", / \+ (?=\w)/, " - "],
  ["return true to return false", /return true\b/, "return false"]
];

function execute(command: string, cwd: string, timeoutMs: number): Promise<"pass" | "fail" | "timeout"> {
  return new Promise((resolve) => {
    const env = { ...process.env };
    delete env["NODE_TEST_CONTEXT"];
    const child = spawn("sh", ["-c", command], { cwd, stdio: "ignore", detached: true, env });
    const timer = setTimeout(() => {
      try {
        process.kill(-(child.pid ?? 0), "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
      resolve("timeout");
    }, timeoutMs);
    child.on("exit", (code) => {
      clearTimeout(timer);
      resolve(code === 0 ? "pass" : "fail");
    });
    child.on("error", () => {
      clearTimeout(timer);
      resolve("fail");
    });
  });
}

export async function runMutationTesting(options: MutationOptions): Promise<MutationReport> {
  if (!options.allowExecute) throw new Error("Mutation testing executes the supplied test command; pass allowExecute explicitly");
  const timeoutMs = options.timeoutMs ?? 120_000;
  const manifest = await discoverProject(options.target, options.scan ?? {});
  const sources = (options.files ?? manifest.sourceFiles).filter((f) => !f.split("/").includes("..") && !f.startsWith("/") && /\.(dart|[jt]sx?|py|swift|kt|java|go)$/.test(f) && !isTestArtifact(f));
  const workspace = await mkdtemp(join(tmpdir(), "qualityguard-mutation-"));
  try {
    await cp(options.target, workspace, { recursive: true, dereference: true, filter: (src) => !/(\/|^)(\.git|\.qualityguard)(\/|$)/.test(src) });
    const baseline = await execute(options.command, workspace, timeoutMs);
    if (baseline !== "pass") {
      return { measured: true, baselinePassed: false, total: 0, killed: 0, survived: 0, score: null, mutants: [], note: "Baseline test run failed in the isolated copy; no mutants were executed." };
    }
    const candidates: Array<{ file: string; line: number; operator: string; replace: (line: string) => string }> = [];
    for (const file of sources) {
      const lines = (await readFile(join(workspace, file), "utf8")).split("\n");
      lines.forEach((text, i) => {
        if (/^\s*(\/\/|#|\*|import |export \{)/.test(text)) return;
        for (const [name, re, to] of operators) {
          if (re.test(text)) candidates.push({ file, line: i + 1, operator: name, replace: (l) => l.replace(re, to) });
        }
      });
    }
    const max = options.maxMutants ?? 20;
    const step = Math.max(1, Math.floor(candidates.length / max));
    const chosen = candidates.filter((_, i) => i % step === 0).slice(0, max);
    const results: MutantResult[] = [];
    for (const m of chosen) {
      const path = join(workspace, m.file);
      const original = await readFile(path, "utf8");
      const lines = original.split("\n");
      lines[m.line - 1] = m.replace(lines[m.line - 1] ?? "");
      await writeFile(path, lines.join("\n"));
      const outcome = await execute(options.command, workspace, timeoutMs);
      await writeFile(path, original);
      results.push({ file: m.file, line: m.line, operator: m.operator, outcome: outcome === "pass" ? "survived" : outcome === "timeout" ? "timeout" : "killed" });
    }
    const killed = results.filter((r) => r.outcome === "killed").length;
    const timeouts = results.filter((r) => r.outcome === "timeout").length;
    const scored = results.length - timeouts;
    return {
      measured: true,
      baselinePassed: true,
      total: results.length,
      killed,
      survived: results.length - killed - timeouts,
      score: scored === 0 ? null : Math.round((killed / scored) * 100),
      mutants: results,
      note: "Simple operator mutations in an isolated temporary copy. A killed mutant is any non-zero test exit, which includes mutants that fail to compile; timeouts are excluded from the score. A survived mutant is a signal, not proof: it can be an equivalent mutant."
    };
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}
