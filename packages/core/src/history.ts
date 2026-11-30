import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Finding } from "./finding.js";

export const snapshotEntrySchema = z.object({
  fingerprint: z.string(),
  ruleId: z.string(),
  file: z.string().optional(),
  severity: z.string(),
  state: z.string(),
  fileSha: z.string().optional()
});

export const historySchema = z.object({
  audits: z.array(z.object({ id: z.string(), at: z.string(), findings: z.array(snapshotEntrySchema), resolved: z.array(z.string()).default([]) })).default([]),
  decisions: z
    .array(
      z.object({
        fingerprint: z.string(),
        ruleId: z.string(),
        kind: z.enum(["accepted", "optional"]),
        reason: z.string().min(10),
        decidedOn: z.string(),
        fileSha: z.string().optional(),
        approvalEvidence: z.string().optional()
      })
    )
    .default([])
});

export type History = z.infer<typeof historySchema>;
export type Decision = History["decisions"][number];

export interface ChangeSet {
  previousAuditId?: string;
  newFindings: string[];
  resolved: string[];
  unchanged: string[];
  accepted: string[];
  reopened: Array<{ fingerprint: string; reason: string }>;
  regressions: string[];
  severityChanged: Array<{ fingerprint: string; from: string; to: string }>;
  rejectedDecisions: Array<{ fingerprint: string; reason: string }>;
}

export const emptyHistory = (): History => ({ audits: [], decisions: [] });

export async function loadHistory(path: string): Promise<History> {
  const text = await readFile(path, "utf8").catch(() => undefined);
  return text === undefined ? emptyHistory() : historySchema.parse(JSON.parse(text));
}

export async function fileShaOf(root: string, file: string | undefined): Promise<string | undefined> {
  if (!file) return undefined;
  const text = await readFile(join(root, file)).catch(() => undefined);
  return text === undefined ? undefined : createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export function recordDecision(history: History, decision: Decision, mandatoryRuleIds: ReadonlySet<string>): { history: History; error?: string } {
  if (mandatoryRuleIds.has(decision.ruleId) && !decision.approvalEvidence) {
    return { history, error: `${decision.ruleId} is a mandatory requirement; accepting it needs approvalEvidence` };
  }
  const rest = history.decisions.filter((d) => d.fingerprint !== decision.fingerprint);
  return { history: { ...history, decisions: [...rest, decision] } };
}

export async function applyDecisionsAndCompare(
  root: string,
  history: History,
  findings: readonly Finding[],
  mandatoryRuleIds: ReadonlySet<string>,
  scope: { executedRules?: ReadonlySet<string>; fullScope?: boolean } = {}
): Promise<{ findings: Finding[]; changes: ChangeSet; snapshotEntries: z.infer<typeof snapshotEntrySchema>[] }> {
  const previous = history.audits.at(-1);
  const prevByFp = new Map((previous?.findings ?? []).map((f) => [f.fingerprint, f]));
  const everResolved = new Set(history.audits.flatMap((a) => a.resolved));
  const decisions = new Map(history.decisions.map((d) => [d.fingerprint, d]));
  const changes: ChangeSet = { newFindings: [], resolved: [], unchanged: [], accepted: [], reopened: [], regressions: [], severityChanged: [], rejectedDecisions: [] };
  if (previous) changes.previousAuditId = previous.id;
  const out: Finding[] = [];
  const entries: z.infer<typeof snapshotEntrySchema>[] = [];

  for (const f of findings) {
    const sha = await fileShaOf(root, f.location?.file);
    const decision = decisions.get(f.fingerprint);
    let current: Finding = f;
    if (f.state === "FAIL" && decision) {
      if ((mandatoryRuleIds.has(f.ruleId) || f.severity === "critical") && !decision.approvalEvidence) {
        changes.rejectedDecisions.push({ fingerprint: f.fingerprint, reason: "mandatory or critical findings cannot be accepted without approval evidence" });
      } else if (decision.fileSha && sha && decision.fileSha !== sha) {
        changes.reopened.push({ fingerprint: f.fingerprint, reason: `implementation changed since ${decision.decidedOn}; ${decision.kind} decision no longer supported by evidence` });
      } else {
        current = { ...f, state: decision.kind === "accepted" ? "ACCEPTED" : "OPTIONAL" };
        changes.accepted.push(f.fingerprint);
      }
    }
    out.push(current);
    entries.push({ fingerprint: f.fingerprint, ruleId: f.ruleId, ...(f.location?.file ? { file: f.location.file } : {}), severity: f.severity, state: current.state, ...(sha ? { fileSha: sha } : {}) });
    if (current.state !== "FAIL") continue;
    const before = prevByFp.get(f.fingerprint);
    if (!before) {
      (everResolved.has(f.fingerprint) ? changes.regressions : changes.newFindings).push(f.fingerprint);
    } else {
      changes.unchanged.push(f.fingerprint);
      if (before.severity !== f.severity) changes.severityChanged.push({ fingerprint: f.fingerprint, from: before.severity, to: f.severity });
    }
  }
  const currentFps = new Set(findings.map((f) => f.fingerprint));
  for (const before of previous?.findings ?? []) {
    if (before.state !== "FAIL" || currentFps.has(before.fingerprint)) continue;
    const ruleRan = scope.executedRules === undefined || scope.executedRules.has(before.ruleId);
    if (scope.fullScope !== false && ruleRan) changes.resolved.push(before.fingerprint);
  }
  return { findings: out, changes, snapshotEntries: entries };
}

export function appendAudit(history: History, id: string, at: string, entries: z.infer<typeof snapshotEntrySchema>[], resolved: string[]): History {
  return { ...history, audits: [...history.audits, { id, at, findings: entries, resolved }].slice(-20) };
}
