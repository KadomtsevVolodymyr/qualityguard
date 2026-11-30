import type { AuditReport } from "./audit.js";

export type ReportFormat = "json" | "markdown" | "sarif" | "html" | "junit" | "csv";

export function renderReport(report: AuditReport, format: ReportFormat): string {
  if (format === "json") return JSON.stringify(report, null, 2) + "\n";
  if (format === "sarif") return renderSarif(report);
  if (format === "html") return renderHtml(report);
  if (format === "junit") return renderJunit(report);
  if (format === "csv") return renderCsv(report);
  return renderMarkdown(report);
}

function renderMarkdown(report: AuditReport): string {
  const s = report.summary;
  const lines = [
    `# QualityGuard audit`,
    ``,
    `Target: \`${report.target}\` | Framework ${report.frameworkVersion} | ${report.generatedAt}`,
    ``,
    `## Score`,
    `${report.score.score}/100 (penalties ${report.score.penalties})${report.score.ceilingReason ? `, ${report.score.ceilingReason}` : ""}. The score covers executed checks only and never hides critical findings.`,
    ``,
    `## Verified coverage`,
    `${report.verifiedCoverage.executed} of ${report.verifiedCoverage.applicable} applicable rules were executed by a validator. Unexecuted rules are not passes.`,
    ``,
    `| State | Count |`,
    `| --- | --- |`,
    ...Object.entries(s).map(([k, v]) => `| ${k} | ${v} |`),
    ``,
    `## Findings (${report.findings.length})`
  ];
  for (const f of report.findings) {
    lines.push(
      ``,
      `### ${f.ruleId} (${f.severity}, ${f.confidence} confidence, fix risk ${f.remediationRisk})`,
      `- Location: ${f.location ? `${f.location.file}${f.location.line ? `:${f.location.line}` : ""}` : "n/a"}`,
      `- Observed: ${f.observed}`,
      `- Expected: ${f.expected}`,
      `- Evidence: ${f.evidence}`,
      `- Recommendation: ${f.recommendation}`,
      `- Fingerprint: ${f.fingerprint}`,
      `- Source: ${f.aiAssisted ? "AI-assisted (evidence machine-checked)" : "deterministic validator"}`
    );
    if (f.exception) lines.push(`- EXCEPTION: ${f.exception.justification} (owner ${f.exception.owner}, expires ${f.exception.expires})`);
  }
  if (report.stalePolicySources.length > 0) {
    lines.push(``, `## Policy freshness`, `Unverified or stale compliance sources: ${report.stalePolicySources.join(", ")}. Store readiness cannot be claimed.`);
  }
  return lines.join("\n") + "\n";
}

const sarifLevel = { critical: "error", high: "error", medium: "warning", low: "note", informational: "note" } as const;

function renderSarif(report: AuditReport): string {
  const ruleIds = [...new Set(report.findings.map((f) => f.ruleId))].sort();
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: { driver: { name: "qualityguard", version: report.frameworkVersion, rules: ruleIds.map((id) => ({ id })) } },
        results: report.findings.map((f) => ({
          ruleId: f.ruleId,
          level: sarifLevel[f.severity],
          message: { text: f.observed },
          partialFingerprints: { qualityguard: f.fingerprint },
          locations: f.location
            ? [{ physicalLocation: { artifactLocation: { uri: f.location.file }, ...(f.location.line ? { region: { startLine: f.location.line } } : {}) } }]
            : []
        }))
      }
    ]
  };
  return JSON.stringify(sarif, null, 2) + "\n";
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderHtml(report: AuditReport): string {
  const rows = report.findings
    .map((f) => `<tr><td>${esc(f.ruleId)}</td><td>${f.severity}</td><td>${f.confidence}</td><td>${esc(f.location ? `${f.location.file}${f.location.line ? `:${f.location.line}` : ""}` : "")}</td><td>${esc(f.observed)}</td><td>${f.exception ? "excepted" : ""}</td></tr>`)
    .join("\n");
  const states = Object.entries(report.summary).map(([k, v]) => `<li>${k}: ${v}</li>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>QualityGuard audit</title><style>body{font:14px system-ui;margin:2rem;color:#111}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px;text-align:left}</style></head><body><h1>QualityGuard audit</h1><p>${esc(report.target)} | score ${report.score.score}/100</p><p>${report.verifiedCoverage.executed} of ${report.verifiedCoverage.applicable} applicable rules executed. Unexecuted rules are not passes.</p><ul>${states}</ul><table><tr><th>Rule</th><th>Severity</th><th>Confidence</th><th>Location</th><th>Observed</th><th></th></tr>${rows}</table></body></html>\n`;
}

function renderJunit(report: AuditReport): string {
  const cases = report.results
    .filter((r) => r.state === "PASS" || r.state === "FAIL")
    .map((r) => {
      const fs = report.findings.filter((f) => f.ruleId === r.ruleId);
      return r.state === "FAIL"
        ? `<testcase classname="qualityguard" name="${esc(r.ruleId)}">${fs.map((f) => `<failure message="${esc(f.observed)}" type="${f.severity}">${esc(f.location ? `${f.location.file}:${f.location.line ?? 0}` : "")}</failure>`).join("")}</testcase>`
        : `<testcase classname="qualityguard" name="${esc(r.ruleId)}"/>`;
    });
  const skipped = report.results.filter((r) => r.state !== "PASS" && r.state !== "FAIL" && r.state !== "NOT_APPLICABLE").length;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="qualityguard" tests="${cases.length}" failures="${report.summary.FAIL}" skipped="${skipped}">${cases.join("")}</testsuite>\n`;
}

function renderCsv(report: AuditReport): string {
  const cell = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const header = "ruleId,severity,confidence,remediationRisk,file,line,aiAssisted,excepted,observed";
  const rows = report.findings.map((f) => [f.ruleId, f.severity, f.confidence, f.remediationRisk, f.location?.file ?? "", String(f.location?.line ?? ""), String(f.aiAssisted), String(Boolean(f.exception)), f.observed].map(cell).join(","));
  return [header, ...rows].join("\n") + "\n";
}
