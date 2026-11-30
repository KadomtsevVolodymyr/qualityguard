import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { emptySummary, type AuditReport } from "./audit.js";
import type { Finding, ResultState } from "./finding.js";

import type { Rule } from "./rule-schema.js";
import { computeScore } from "./scoring.js";

export const impactCategories = ["user", "security", "reliability", "accessibility", "compliance", "maintenance", "none"] as const;

export const verdictSchema = z.object({
  fingerprint: z.string().min(8),
  verdict: z.enum(["actionable", "low-value", "false-positive", "duplicate"]),
  reason: z.string().min(5),
  duplicateOf: z.string().optional()
});

export type Verdict = z.infer<typeof verdictSchema>;

export const verdictStoreSchema = z.record(verdictSchema);
export type VerdictStore = z.infer<typeof verdictStoreSchema>;

export interface SuppressedFinding {
  finding: Finding;
  reason: string;
  decidedBy: "gate" | "verifier";
}

export interface GateSummary {
  evaluated: number;
  actionable: number;
  suppressed: number;
  protectedKept: number;
  disputed: number;
  verified: number;
  awaitingVerification: number;
}

export interface GateOutcome {
  report: AuditReport;
  needsVerification: Finding[];
}

const severityRank: Record<string, number> = { informational: 0, low: 1, medium: 2, high: 3, critical: 4 };
const lowSeverities = new Set(["low", "informational"]);

export function isProtected(finding: Finding, rule: Rule | undefined): boolean {
  return !finding.aiAssisted || finding.severity === "critical" || rule?.classification === "mandatory";
}

export function requiresVerification(finding: Finding, rule: Rule | undefined): boolean {
  if (!finding.aiAssisted) return false;
  const severe = finding.severity === "critical" || finding.severity === "high";
  return !(severe && finding.confidence === "high" && finding.alternativesChecked !== undefined && finding.impactClaim !== undefined && rule !== undefined);
}

function staticSuppression(finding: Finding, rule: Rule | undefined): string | undefined {
  if (finding.impactClaim?.category === "none") return "no user, security, reliability, accessibility, compliance or maintenance impact stated";
  const optionalRule = rule?.classification === "recommendation" || rule?.classification === "optional";
  if (finding.severity === "informational") return "informational improvement";
  if (optionalRule && lowSeverities.has(finding.severity)) return "low-severity recommendation: expected benefit does not justify a default remediation task";
  if (finding.confidence === "low" && !lowSeverities.has(finding.severity) && finding.severity !== "high") return "low-confidence claim without independent confirmation";
  if (finding.confidence === "low" && finding.severity === "low") return "low-confidence, low-severity claim";
  return undefined;
}

export async function verdictKey(targetRoot: string, finding: Finding): Promise<string> {
  const file = finding.location?.file;
  const content = file ? await readFile(join(targetRoot, file)).catch(() => Buffer.from("")) : Buffer.from("");
  return `${finding.fingerprint}:${createHash("sha256").update(content).digest("hex").slice(0, 16)}`;
}

export async function applyQualityGate(report: AuditReport, rules: readonly Rule[], verdicts: ReadonlyMap<string, Verdict>): Promise<GateOutcome> {
  const byId = new Map(rules.map((r) => [r.id, r]));
  const notApplicable = new Set(report.results.filter((r) => r.state === "NOT_APPLICABLE").map((r) => r.ruleId));
  const kept: Finding[] = [];
  const suppressed: SuppressedFinding[] = [];
  const needsVerification: Finding[] = [];
  const refuted = new Set<string>();
  const summary: GateSummary = { evaluated: 0, actionable: 0, suppressed: 0, protectedKept: 0, disputed: 0, verified: 0, awaitingVerification: 0 };
  const candidates = new Map(report.findings.filter((f) => f.state === "FAIL").map((f) => [f.fingerprint, f]));
  const merges: Array<{ duplicate: Finding; into: string; reason: string }> = [];
  const canMerge = (finding: Finding, target: string | undefined, shielded: boolean): target is string => {
    const original = target && target !== finding.fingerprint ? candidates.get(target) : undefined;
    if (!target || !original) return false;
    const verdict = verdicts.get(target);
    if (verdict && verdict.verdict !== "actionable") return false;
    if (!verdict && !isProtected(original, byId.get(original.ruleId)) && staticSuppression(original, byId.get(original.ruleId))) return false;
    return !shielded || (severityRank[original.severity] ?? 0) >= (severityRank[finding.severity] ?? 0);
  };
  for (const finding of report.findings) {
    if (finding.state !== "FAIL" || finding.exception) {
      kept.push(finding);
      continue;
    }
    summary.evaluated += 1;
    const rule = byId.get(finding.ruleId);
    const shielded = isProtected(finding, rule);
    const verdict = verdicts.get(finding.fingerprint);
    const drop = (reason: string, decidedBy: SuppressedFinding["decidedBy"]) => suppressed.push({ finding, reason, decidedBy });
    const keep = (gate: NonNullable<Finding["gate"]>) => {
      kept.push({ ...finding, gate });
      summary.actionable += 1;
    };
    if (verdict) {
      summary.verified += 1;
      if (verdict.verdict === "actionable") keep({ status: "verified", note: verdict.reason });
      else if (verdict.verdict === "duplicate" && canMerge(finding, verdict.duplicateOf, shielded)) merges.push({ duplicate: finding, into: verdict.duplicateOf as string, reason: verdict.reason });
      else if (verdict.verdict === "duplicate") keep({ status: "unverified", note: "marked duplicate, but no kept finding of equal standing covers it" });
      else if (shielded) {
        summary.disputed += 1;
        keep({ status: "disputed", note: `verifier said ${verdict.verdict}: ${verdict.reason}; kept because the finding is deterministic, mandatory or critical and needs a human decision` });
      } else {
        if (verdict.verdict === "false-positive") refuted.add(finding.ruleId);
        drop(`${verdict.verdict}: ${verdict.reason}`, "verifier");
      }
      continue;
    }
    if (shielded) {
      summary.protectedKept += 1;
      keep({ status: finding.aiAssisted ? "unverified" : "deterministic" });
      if (requiresVerification(finding, rule)) needsVerification.push(finding);
      continue;
    }
    const outsideDetection = notApplicable.has(finding.ruleId);
    const staticReason = staticSuppression(finding, rule) ?? (outsideDetection && lowSeverities.has(finding.severity) ? "low-severity claim for a rule detected as not applicable" : undefined);
    if (staticReason) {
      drop(staticReason, "gate");
      continue;
    }
    keep({ status: "unverified", ...(outsideDetection ? { note: "applicability was not detected for this rule; confirm it applies before acting" } : {}) });
    if (requiresVerification(finding, rule)) needsVerification.push(finding);
  }
  for (const merge of merges) {
    const index = kept.findIndex((f) => f.fingerprint === merge.into);
    const original = kept[index];
    if (!original) {
      kept.push({ ...merge.duplicate, gate: { status: "unverified", note: "marked duplicate but the original was not kept" } });
      summary.actionable += 1;
      continue;
    }
    const location = merge.duplicate.location;
    kept[index] = { ...original, related: [...(original.related ?? []), { ruleId: merge.duplicate.ruleId, ...(location ? { location } : {}) }] };
    suppressed.push({ finding: merge.duplicate, reason: `duplicate of ${merge.into}: ${merge.reason}`, decidedBy: "verifier" });
  }
  summary.suppressed = suppressed.length;
  summary.awaitingVerification = needsVerification.length;
  const stillFailing = new Set(kept.filter((f) => f.state === "FAIL").map((f) => f.ruleId));
  const suppressedRules = new Set(suppressed.map((s) => s.finding.ruleId));
  const mergedRules = new Set(kept.flatMap((f) => (f.related ?? []).map((r) => r.ruleId)));
  const results = report.results.map((r) => {
    if (r.state !== "FAIL" || stillFailing.has(r.ruleId) || !suppressedRules.has(r.ruleId)) return r;
    if (mergedRules.has(r.ruleId)) return { ...r, reason: "violation reported as part of a merged finding with the same root cause" };
    const state: ResultState = refuted.has(r.ruleId) ? "UNVERIFIED" : "OPTIONAL";
    return { ...r, state, reason: refuted.has(r.ruleId) ? "reported violation was refuted on verification; the rule itself is not proven satisfied" : "only suppressed low-value findings; see diagnostics" };
  });
  const states = emptySummary();
  for (const r of results) states[r.state] += 1;
  const executed = states.PASS + states.FAIL + states.ACCEPTED + states.OPTIONAL;
  return {
    report: { ...report, findings: kept, results, summary: states, score: computeScore(kept), verifiedCoverage: { ...report.verifiedCoverage, executed }, suppressed, gate: summary },
    needsVerification
  };
}

export function renderVerifyPack(findings: readonly Finding[], rules: readonly Rule[], suggestedModel?: string): string {
  const byId = new Map(rules.map((r) => [r.id, r]));
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}...` : s);
  const ids = [...new Set(findings.map((f) => f.ruleId))].sort();
  const cards = ids.map((id) => {
    const rule = byId.get(id);
    if (!rule) return `- ${id}`;
    return `- ${id} [${rule.severity}/${rule.classification}] ${rule.title}\n  OK when: ${clip([...(rule.audit?.validEquivalents ?? []), ...rule.exceptions].join("; "), 320) || "(none listed)"}`;
  });
  const sorted = [...findings].sort((a, b) => (a.location?.file ?? "").localeCompare(b.location?.file ?? "") || (a.location?.line ?? 0) - (b.location?.line ?? 0));
  const items = sorted.map((f) => `- ${f.fingerprint} ${f.ruleId} ${f.location?.file ?? "?"}:${f.location?.line ?? "?"}\n  claim: ${clip(f.observed, 240)}`);
  return [
    "# Finding verification pack",
    suggestedModel ? `Suggested verifier model (hint only; QualityGuard cannot select models): ${suggestedModel}` : "",
    "Verify each claim against the project code. Read each cited file once; items are grouped by file. Check shared wrappers and global handlers before accepting a claim.",
    "Verdicts: actionable = applicable, proven by the code, not satisfied elsewhere, has concrete user, security, reliability, accessibility, compliance or maintenance impact, and the fix is worth its cost and regression risk. low-value = true but trivial, theoretical, a preference, or not worth a task. false-positive = wrong, not applicable, or already satisfied. duplicate = the same code change would fully resolve both items (set duplicateOf to the most severe, most specific item, which you must mark actionable); two different fixes are not duplicates. A real vulnerability or real defect stays actionable even when the fix is expensive.",
    "Output JSON only: [{\"fingerprint\",\"verdict\",\"reason\" (under 12 words),\"duplicateOf\"?}] with one entry per item.",
    "",
    "## Rules",
    ...cards,
    "",
    "## Claims",
    ...items,
    ""
  ].join("\n");
}
