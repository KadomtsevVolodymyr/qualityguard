import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AuditReport } from "./audit.js";
import { renderHtmlReport } from "./html-report.js";
import { renderReport } from "./reporting.js";
import type { ReportModel } from "./report-model.js";
import { buildAgentRemediationBundle } from "./agent-remediation.js";

export function auditIdFor(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "").replace("T", "-");
}

export function historyFileFor(outputDir: string, target: string): string {
  return join(outputDir, `history-${createHash("sha256").update(target).digest("hex").slice(0, 10)}.json`);
}

export async function writeReportBundle(outputDir: string, model: ReportModel, report: AuditReport): Promise<string> {
  const dir = join(outputDir, model.meta.auditId);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), renderHtmlReport(model));
  await writeFile(join(dir, "report.json"), renderReport(report, "json"));
  await writeFile(join(dir, "report.md"), renderReport(report, "markdown"));
  await writeFile(join(dir, "report.sarif"), renderReport(report, "sarif"));
  await writeFile(
    join(dir, "remediation-plan.json"),
    JSON.stringify({ schema: "qualityguard-remediation-plan/1", auditId: model.meta.auditId, status: model.status.overall, tasks: model.plan.tasks, manualVerification: model.plan.manual, constraints: ["Change only the locations listed in each task", "Never edit tests, golden files or snapshots to make checks pass", "Tasks marked requiresApproval need explicit human approval", "Optional enhancements are excluded"] }, null, 2) + "\n"
  );
  const bundle = buildAgentRemediationBundle(model.plan.tasks, report.findings);
  await writeFile(join(dir, "agent-remediation.md"), bundle.markdown);
  await writeFile(join(dir, "agent-remediation.json"), JSON.stringify(bundle.json, null, 2) + "\n");
  return dir;
}
