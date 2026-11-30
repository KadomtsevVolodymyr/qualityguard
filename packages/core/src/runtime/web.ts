import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { redact } from "../finding.js";
import { runProcess } from "./exec.js";
import { blocked, defaultAllowedHosts, isHostAllowed, type RuntimeResult } from "./types.js";
import { webScriptSource } from "./web-script.js";

export interface WebSpec {
  baseUrl: string;
  allowExecute: boolean;
  allowHosts?: string[];
  paths?: string[];
  projectDir?: string;
  viewports?: number[];
  timeoutMs?: number;
  slowMs?: number;
}

export const webCheckCatalog: Record<string, string[]> = {
  "console-errors": [],
  "mixed-content": [],
  "dom-img-alt": ["ACC-SRD-003"],
  "dom-input-labels": ["ACC-SRD-007"],
  "dom-button-names": ["ACC-SRD-001"],
  axe: [],
  "keyboard-focus-visible": ["ACC-FOC-002"],
  "keyboard-no-trap": ["ACC-FOC-004"],
  "keyboard-tab-order": ["ACC-FOC-006", "ACC-FOC-001"],
  "responsive-overflow": ["UI-LAY-007"],
  "offline-state": ["UX-OFF-001"],
  "slow-network": ["UX-OFF-007"]
};

export const playwrightInstallInstruction =
  "Playwright is not available. Install it yourself in the project: npm install --save-dev playwright && npx playwright install chromium (optional: npm install --save-dev axe-core). QualityGuard never installs tools.";

function blockedAll(why: string, startedAt: number): RuntimeResult[] {
  return Object.entries(webCheckCatalog).map(([name, ids]) => blocked(`web.${name}`, ids, why, startedAt));
}

interface ScriptOutput {
  fatal?: string;
  detail?: string;
  results?: Array<{ name: string; state: "PASS" | "FAIL" | "BLOCKED"; evidence: string; partial?: boolean }>;
}

export async function runWebChecks(spec: WebSpec): Promise<RuntimeResult[]> {
  const started = Date.now();
  if (spec.allowExecute !== true) return blockedAll("allowExecute is not set; web checks were not run", started);
  let base: URL;
  try {
    base = new URL(spec.baseUrl);
  } catch {
    return blockedAll(`Invalid baseUrl: ${spec.baseUrl}`, started);
  }
  if (base.protocol !== "http:" && base.protocol !== "https:") return blockedAll(`Unsupported protocol ${base.protocol}`, started);
  if (!isHostAllowed(base, spec.allowHosts)) {
    return blockedAll(`Host ${base.hostname} is not allowed; add it to allowHosts to browse it explicitly`, started);
  }
  const paths = spec.paths && spec.paths.length > 0 ? spec.paths : ["/"];
  for (const p of paths) {
    let u: URL;
    try {
      u = new URL(p, base);
    } catch {
      return blockedAll(`Invalid path: ${p}`, started);
    }
    if (u.origin !== base.origin) return blockedAll(`Path ${p} leaves the base origin`, started);
  }
  const projectDir = resolve(spec.projectDir ?? process.cwd());
  const timeoutMs = spec.timeoutMs ?? 20_000;
  const cfg = {
    baseUrl: base.toString(),
    paths,
    projectDir,
    allowHosts: spec.allowHosts ?? [...defaultAllowedHosts],
    viewports: spec.viewports ?? [320, 768, 1280],
    timeoutMs,
    slowMs: spec.slowMs ?? 3000
  };
  const dir = await mkdtemp(join(tmpdir(), "qg-web-"));
  try {
    const script = join(dir, "qg-web-check.cjs");
    await writeFile(script, webScriptSource, "utf8");
    const total = timeoutMs * (4 + paths.length * 8);
    const run = await runProcess(process.execPath, [script, JSON.stringify(cfg)], { cwd: projectDir, timeoutMs: total, maxBytes: 256 * 1024 });
    if (run.timedOut) return blockedAll(`Web checks exceeded ${total}ms and were killed`, started);
    const marker = run.stdout.lastIndexOf("QG_RESULT:");
    if (marker < 0) return blockedAll(redact(`Web check runner produced no result (exit ${run.code}): ${run.stderr.slice(0, 200)}`), started);
    let out: ScriptOutput;
    try {
      out = JSON.parse(run.stdout.slice(marker + "QG_RESULT:".length).trim()) as ScriptOutput;
    } catch {
      return blockedAll("Web check runner output was not valid JSON", started);
    }
    if (out.fatal === "playwright-missing") return blockedAll(playwrightInstallInstruction, started);
    if (out.fatal === "browser-missing") {
      return blockedAll(`Playwright is installed but no browser could launch (${redact(out.detail ?? "")}). Run: npx playwright install chromium`, started);
    }
    if (out.fatal || !out.results) return blockedAll(redact(`Web check runner failed: ${out.detail ?? out.fatal ?? "unknown"}`), started);
    const durationMs = Date.now() - started;
    return out.results.map((r): RuntimeResult => {
      const res: RuntimeResult = {
        checkId: `web.${r.name}`,
        ruleIds: webCheckCatalog[r.name] ?? [],
        state: r.state,
        evidence: redact(r.evidence),
        durationMs
      };
      if (r.partial === true) res.partial = true;
      return res;
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
