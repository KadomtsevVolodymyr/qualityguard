import type { Finding } from "./finding.js";
import type { RemediationTask } from "./report-model.js";

export interface AgentRemediationEntry {
  taskId: string;
  ruleId: string;
  priority: string;
  title: string;
  problem: string;
  evidence: Array<{ file: string; line?: number; detail: string }>;
  scope: Array<{ file: string; line?: number }>;
  constraints: string[];
  steps: string[];
  acceptanceCriteria: string[];
  verification: string[];
  testIntegrity: string;
  stopAndAsk: string;
  requiresApproval: boolean;
  dependsOn: string[];
}

export interface AgentRemediationBundle {
  version: 1;
  tasks: AgentRemediationEntry[];
}

export const testIntegrityReminder = "Never edit, delete, skip, loosen or regenerate tests, golden files, snapshots or fixtures to make a check pass. If a test fails after the change, report it instead of changing the test.";
export const stopAndAskReminder = "If fixing this requires touching files or behavior outside the scope above, or the evidence no longer matches the code, stop and ask before continuing.";

function entryOf(task: RemediationTask, findings: readonly Finding[]): AgentRemediationEntry {
  const own = findings.filter((f) => task.findingFingerprints.includes(f.fingerprint) || (f.ruleId === task.ruleId && task.findingFingerprints.length === 0));
  return {
    taskId: task.id,
    ruleId: task.ruleId,
    priority: task.priority,
    title: task.title,
    problem: own[0]?.observed ?? task.why,
    evidence: own.map((f) => ({ file: f.location?.file ?? "n/a", ...(f.location?.line ? { line: f.location.line } : {}), detail: f.evidence })),
    scope: task.where,
    constraints: [...task.mustRemainUnchanged, ...task.regressionRisks],
    steps: task.steps,
    acceptanceCriteria: task.completionCriteria,
    verification: task.verification,
    testIntegrity: testIntegrityReminder,
    stopAndAsk: stopAndAskReminder,
    requiresApproval: task.requiresApproval,
    dependsOn: task.dependsOn
  };
}

const place = (p: { file: string; line?: number | undefined }) => (p.line ? `${p.file}:${p.line}` : p.file);
const list = (items: readonly string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : "- none");

function renderEntry(e: AgentRemediationEntry): string {
  return [
    `## ${e.taskId} (${e.priority}): ${e.title}`,
    ``,
    `Rule: ${e.ruleId}${e.requiresApproval ? " (requires explicit human approval before any change)" : ""}`,
    e.dependsOn.length ? `Do first: ${e.dependsOn.join(", ")}` : ``,
    ``,
    `### Problem`,
    e.problem,
    ``,
    `### Evidence`,
    list(e.evidence.map((x) => `${place(x)}: ${x.detail}`)),
    ``,
    `### Scope`,
    `Only these locations may change:`,
    list(e.scope.map(place)),
    ``,
    `### Constraints`,
    list(e.constraints),
    ``,
    `### Steps`,
    e.steps.map((s, i) => `${i + 1}. ${s}`).join("\n"),
    ``,
    `### Acceptance criteria`,
    list(e.acceptanceCriteria),
    ``,
    `### Verification`,
    list(e.verification),
    ``,
    `### Test integrity`,
    e.testIntegrity,
    ``,
    `### Stop and ask`,
    e.stopAndAsk
  ].filter((line, i, all) => !(line === "" && all[i - 1] === "")).join("\n");
}

export function buildAgentRemediationBundle(tasks: RemediationTask[], findings: Finding[]): { markdown: string; json: AgentRemediationBundle } {
  const entries = tasks.map((t) => entryOf(t, findings));
  const header = [
    "# QualityGuard remediation instructions",
    "",
    "Each task below is self-contained. Work one task at a time, make the smallest change that satisfies it, and keep everything else unchanged.",
    ""
  ].join("\n");
  const markdown = `${header}\n${entries.map(renderEntry).join("\n\n")}\n`;
  return { markdown, json: { version: 1, tasks: entries } };
}
