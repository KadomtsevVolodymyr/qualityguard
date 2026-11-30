import type { CoverageManifest } from "./coverage-manifest.js";
import type { AuditReport, OverallStatus } from "./audit.js";
import { overallStatus } from "./audit.js";
import type { Finding, ResultState } from "./finding.js";
import type { ChangeSet } from "./history.js";
import type { Rule } from "./rule-schema.js";
import type { Source } from "./sources.js";
import type { PolicyStatusRow } from "./policy-sync.js";
import type { TestInventory } from "./test-inventory.js";
import type { MutationReport } from "./mutation.js";

export const categoryByPrefix: Record<string, string> = {
  SEC: "Security", SUP: "Security", PRV: "Privacy", AUT: "Authentication", ATZ: "Authorization", SES: "Authentication",
  UX: "UX", FRM: "UX", UI: "UI", FLW: "User flows", NAV: "User flows", LCY: "User flows", ACC: "Accessibility", PRF: "Performance", MEM: "Performance",
  NET: "Reliability", DAT: "Data integrity", STO: "Data integrity", PAY: "Payments", SUB: "Subscriptions", NTF: "Mobile platforms", DLK: "Mobile platforms",
  MOB: "Mobile platforms", WEB: "Web platforms", LOC: "UI", BE: "Backend", API: "API", DB: "Database", INF: "Infrastructure", CI: "Infrastructure",
  OBS: "Production readiness", PRD: "Production readiness", REL: "Production readiness", TST: "Test quality", TQA: "Test quality",
  APL: "Apple App Store compliance", GPL: "Google Play compliance"
};

export const allCategories = [...new Set(Object.values(categoryByPrefix))];
export const categoryOf = (ruleId: string): string => categoryByPrefix[ruleId.split("-")[0] ?? ""] ?? "Other";

export type Priority = "P0" | "P1" | "P2" | "P3";

export interface RemediationTask {
  id: string;
  priority: Priority;
  ruleId: string;
  category: string;
  title: string;
  why: string;
  where: Array<{ file: string; line?: number }>;
  findingFingerprints: string[];
  smallestSolution: string;
  steps: string[];
  mustRemainUnchanged: string[];
  verification: string[];
  completionCriteria: string[];
  regressionRisks: string[];
  dependsOn: string[];
  requiresApproval: boolean;
  complexity: string;
  agentInstruction: string;
}

export interface DeferredTask {
  task: RemediationTask;
  reason: string;
}

export interface ManualTask {
  ruleId: string;
  category: string;
  title: string;
  evidenceNeeded: string;
}

const complexityOf: Record<string, string> = { trivial: "trivial (single-line change)", low: "low", moderate: "moderate (several files or behavior-adjacent)", high: "high (needs design and approval)", critical: "critical (needs design, approval and staged rollout)" };

export function priorityOf(f: Finding, rule: Rule): Priority {
  if (f.severity === "critical") return "P0";
  if (rule.classification === "mandatory" && (f.severity === "high" || f.severity === "medium")) return "P0";
  if (f.severity === "high") return "P1";
  if (f.severity === "medium") return "P2";
  return "P3";
}

const rank: Record<Priority, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

export interface ResolutionPlanOptions {
  maxTasks?: number;
  maxFiles?: number;
}

const precedence: Record<string, number> = { "Apple App Store compliance": 0, "Google Play compliance": 0, Security: 1, Privacy: 1, Authentication: 1, Authorization: 1, "Data integrity": 2, Payments: 2, Subscriptions: 2, Accessibility: 3, Reliability: 4, UX: 5, "User flows": 5, UI: 6, Performance: 7 };
const securityLike = new Set(["Security", "Privacy", "Authentication", "Authorization", "Apple App Store compliance", "Google Play compliance"]);

export function buildResolutionPlan(report: AuditReport, rules: readonly Rule[], options: ResolutionPlanOptions = {}): { tasks: RemediationTask[]; manual: ManualTask[]; deferred: DeferredTask[]; coordination: string[] } {
  const byId = new Map(rules.map((r) => [r.id, r]));
  const groups = new Map<string, Finding[]>();
  for (const f of report.findings.filter((x) => x.state === "FAIL" && !x.exception)) groups.set(f.ruleId, [...(groups.get(f.ruleId) ?? []), f]);
  const tasks: RemediationTask[] = [];
  for (const [ruleId, findings] of groups) {
    const rule = byId.get(ruleId);
    if (!rule) continue;
    const priority = findings.map((f) => priorityOf(f, rule)).sort((a, b) => rank[a] - rank[b])[0] ?? "P3";
    const where = findings.flatMap((f) => (f.location ? [{ file: f.location.file, ...(f.location.line ? { line: f.location.line } : {}) }] : []));
    const files = [...new Set(where.map((w) => w.file))];
    const steps = [
      `Open ${files.join(", ") || "the affected code"} and confirm each cited location still shows: ${findings[0]?.observed ?? rule.intent}`,
      `Apply the smallest change that satisfies: ${rule.acceptanceCriteria.join(" ")}`,
      ...(rule.remediation.template ? [rule.remediation.template] : []),
      `Check the valid equivalents before changing anything: ${rule.audit?.validEquivalents.join("; ") || "none listed"}`,
      "Re-run the QualityGuard audit for this rule and confirm the finding no longer appears"
    ];
    const unchanged = [
      ...(rule.remediation.preserveBusinessLogic ? ["business logic"] : []),
      ...(rule.remediation.preserveDesignSystem ? ["design system and visual identity"] : []),
      "navigation, public API contracts, schemas, authentication, pricing and payment behavior",
      ...(rule.remediation.allowNewDependencies ? [] : ["dependency list (no new dependencies)"])
    ];
    const verification = [...(rule.audit?.passSignals ?? []), ...(rule.audit?.runtimeCheck ? [`Runtime: ${rule.audit.runtimeCheck}`] : [])];
    const task: RemediationTask = {
      id: `RT-${ruleId}`,
      priority,
      ruleId,
      category: categoryOf(ruleId),
      title: rule.title,
      why: rule.intent,
      where,
      findingFingerprints: findings.map((f) => f.fingerprint),
      smallestSolution: findings[0]?.recommendation ?? rule.checks[0] ?? rule.intent,
      steps,
      mustRemainUnchanged: unchanged,
      verification,
      completionCriteria: rule.acceptanceCriteria,
      regressionRisks: [...rule.exceptions.map((e) => `Do not break the intentional case: ${e}`), `Fix risk is ${rule.fixRisk}.`],
      dependsOn: rule.dependsOn.filter((d) => groups.has(d)).map((d) => `RT-${d}`),
      requiresApproval: rule.remediation.requiresApproval || rule.autofix === "none" && (rule.fixRisk === "high" || rule.fixRisk === "critical"),
      complexity: complexityOf[rule.fixRisk] ?? rule.fixRisk,
      agentInstruction: ""
    };
    task.agentInstruction = renderAgentInstruction(task, findings);
    tasks.push(task);
  }
  tasks.sort((a, b) => rank[a.priority] - rank[b.priority] || a.ruleId.localeCompare(b.ruleId));
  const coordination: string[] = [];
  const dropped = new Set<string>();
  for (const a of tasks) {
    const ra = byId.get(a.ruleId);
    for (const b of tasks) {
      if (a === b || dropped.has(a.id) || dropped.has(b.id) || !ra?.conflictsWith.includes(b.ruleId)) continue;
      const pa = precedence[a.category] ?? 9;
      const pb = precedence[b.category] ?? 9;
      const loser = pa <= pb ? b : a;
      const winner = loser === a ? b : a;
      dropped.add(loser.id);
      coordination.push(`${loser.ruleId} conflicts with ${winner.ruleId}; ${winner.ruleId} takes precedence (${winner.category} before ${loser.category}), so ${loser.ruleId} is not planned.`);
    }
  }
  const afterConflicts = tasks.filter((t) => !dropped.has(t.id));
  const deferred: DeferredTask[] = [];
  const candidates: RemediationTask[] = [];
  for (const task of afterConflicts) {
    const rule = byId.get(task.ruleId) as Rule;
    const fs = groups.get(task.ruleId) ?? [];
    const lowImpact = fs.every((f) => f.severity === "low" || f.severity === "informational");
    const costly = rule.fixRisk === "moderate" || rule.fixRisk === "high" || rule.fixRisk === "critical";
    if (lowImpact && costly && rule.classification !== "mandatory" && !securityLike.has(task.category)) deferred.push({ task, reason: "cost-benefit: low impact, but the fix carries moderate or higher regression risk" });
    else candidates.push(task);
  }
  const maxTasks = options.maxTasks ?? 8;
  const maxFiles = options.maxFiles ?? 15;
  const kept: RemediationTask[] = [];
  const touched = new Set<string>();
  for (const task of candidates) {
    const files = task.where.map((w) => w.file);
    const newFiles = files.filter((f) => !touched.has(f));
    const always = task.priority === "P0";
    if (!always && (kept.length >= maxTasks || touched.size + newFiles.length > maxFiles)) {
      deferred.push({ task, reason: "change budget: deferred to the next round" });
      continue;
    }
    files.forEach((f) => touched.add(f));
    kept.push(task);
  }
  for (const task of kept) {
    const others = report.findings.filter((f) => f.state === "FAIL" && f.ruleId !== task.ruleId && task.where.some((w) => w.file === f.location?.file)).map((f) => f.ruleId);
    if (others.length > 0) task.regressionRisks.push(`Other findings in the same files: ${[...new Set(others)].join(", ")}; re-check them after this change.`);
  }
  const manual: ManualTask[] = report.results
    .filter((r) => r.state === "NEEDS_MANUAL_REVIEW")
    .flatMap((r) => {
      const rule = byId.get(r.ruleId);
      return rule ? [{ ruleId: rule.id, category: categoryOf(rule.id), title: rule.title, evidenceNeeded: rule.audit?.manualEvidence ?? r.reason }] : [];
    });
  return { tasks: kept, manual, deferred, coordination };
}

export function renderAgentInstruction(task: RemediationTask, findings: readonly Finding[]): string {
  const evidence = findings.map((f) => `- ${f.location ? `${f.location.file}${f.location.line ? `:${f.location.line}` : ""}` : "n/a"}: ${f.evidence}`).join("\n");
  return [
    `# Remediation task ${task.id} (${task.priority}): ${task.title}`,
    ``,
    `Confirmed problem: ${findings[0]?.observed ?? task.why}`,
    `Why it matters: ${task.why}`,
    `Evidence:\n${evidence}`,
    `Scope: only the locations above. Do not change anything else.`,
    `Must remain unchanged: ${task.mustRemainUnchanged.join("; ")}.`,
    `Steps:\n${task.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    `Acceptance criteria:\n${task.completionCriteria.map((c) => `- ${c}`).join("\n")}`,
    `Never edit tests, golden files or snapshots to make checks pass. ${task.requiresApproval ? "This task requires explicit human approval before any change." : ""}`
  ].join("\n");
}

export interface CategoryResult {
  name: string;
  applicable: number;
  verified: number;
  confirmedFindings: number;
  pending: number;
  states: Partial<Record<ResultState, number>>;
}

export interface ReportModel {
  schema: "qualityguard-report/1";
  meta: { project: string; technologies: string[]; platforms: string[]; date: string; scope: string; version: string; profiles: string[]; auditId: string };
  status: { overall: OverallStatus; message: string; pendingRules: number };
  summary: { bySeverity: Record<string, number>; passed: number; accepted: number; optional: number; notApplicable: number; unverified: number; releaseBlockers: number; score: { score: number; ceilingReason?: string; penalties: number } };
  coverage: { executed: number; applicable: number; aiAssisted: number };
  topicCoverage?: CoverageManifest;
  gate?: NonNullable<AuditReport["gate"]>;
  findings: Array<Finding & { category: string; title: string; platforms: string[]; feature: string; impact: string; steps: string[]; acceptanceCriteria: string[]; regressionRisks: string[]; verification: string[]; references: Array<{ title: string; url: string; verifiedOn?: string }>; complexity: string; requiresApproval: boolean; releaseBlocker: boolean; priority: Priority }>;
  optional: Array<{ ruleId: string; title: string; observed: string }>;
  plan: { tasks: RemediationTask[]; manual: ManualTask[]; deferred: DeferredTask[]; coordination: string[] };
  completion: { done: boolean; criteria: Array<{ name: string; met: boolean; detail: string }> };
  depth: string;
  efficiency: AuditReport["efficiency"];
  resources?: AuditReport["resources"];
  context?: { unknown: string[]; intentionalDecisions: number; criticalJourneys: number; applied: string[]; rejected: string[] };
  categories: CategoryResult[];
  hiddenCategories: string[];
  rules: Array<{ ruleId: string; title: string; category: string; state: ResultState; reason: string; source: string }>;
  compliance: Record<"apple" | "google", { violations: string[]; verified: string[]; conditional: string[]; notApplicable: string[]; manual: string[]; unsupported: string[]; policySources: Array<{ id: string; title: string; url: string; state: string; detail: string }> }>;
  testQuality?: { inventory?: TestInventory; mutation?: MutationReport; assessment: string };
  changes?: ChangeSet;
  config: { exceptions: AuditReport["exceptions"] };
}

export interface ModelInputs {
  report: AuditReport;
  rules: readonly Rule[];
  sources: readonly Source[];
  policyRows: readonly PolicyStatusRow[];
  profiles?: string[];
  scope?: string;
  auditId: string;
  includeOptional?: boolean;
  changes?: ChangeSet;
  testInventory?: TestInventory;
  mutation?: MutationReport;
  planOptions?: ResolutionPlanOptions;
  context?: { unknown: string[]; intentionalDecisions: number; criticalJourneys: number; applied: string[]; rejected: string[] };
}

export function buildReportModel(input: ModelInputs): ReportModel {
  const { report, rules } = input;
  const byId = new Map(rules.map((r) => [r.id, r]));
  const srcById = new Map(input.sources.map((s) => [s.id, s]));
  const mandatory = new Set(rules.filter((r) => r.classification === "mandatory").map((r) => r.id));
  const status = overallStatus(report, mandatory);
  const details = report.findings
    .filter((f) => f.state === "FAIL" && !f.exception)
    .map((f) => {
      const rule = byId.get(f.ruleId) as Rule;
      return {
        ...f,
        category: categoryOf(f.ruleId),
        title: rule.title,
        platforms: rule.platforms,
        feature: `${rule.category}/${rule.subcategory}`,
        impact: rule.intent,
        steps: [`Confirm the cited location: ${f.observed}`, `Apply the smallest change satisfying: ${rule.acceptanceCriteria.join(" ")}`, "Re-run the audit for this rule"],
        acceptanceCriteria: rule.acceptanceCriteria,
        regressionRisks: [...rule.exceptions.map((e) => `Keep intentional case intact: ${e}`), `Fix risk: ${rule.fixRisk}`],
        verification: rule.audit?.passSignals ?? rule.checks,
        references: rule.references.flatMap((r) => {
          const s = srcById.get(r.sourceId);
          const row = input.policyRows.find((p) => p.sourceId === r.sourceId);
          return s ? [{ title: `${s.title}${r.section ? ` ${r.section}` : ""}`, url: s.url, ...(row?.state === "verified-current" ? { verifiedOn: row.detail } : {}) }] : [];
        }),
        complexity: complexityOf[rule.fixRisk] ?? rule.fixRisk,
        requiresApproval: rule.remediation.requiresApproval,
        releaseBlocker: priorityOf(f, rule) === "P0",
        priority: priorityOf(f, rule)
      };
    })
    .sort((a, b) => rank[a.priority] - rank[b.priority] || a.ruleId.localeCompare(b.ruleId));
  const bySeverity: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, informational: 0 };
  for (const f of details) bySeverity[f.severity] = (bySeverity[f.severity] ?? 0) + 1;

  const categories = new Map<string, CategoryResult>();
  for (const r of report.results) {
    const name = categoryOf(r.ruleId);
    const c = categories.get(name) ?? { name, applicable: 0, verified: 0, confirmedFindings: 0, pending: 0, states: {} };
    c.states[r.state] = (c.states[r.state] ?? 0) + 1;
    if (r.state !== "NOT_APPLICABLE") c.applicable += 1;
    if (r.state === "PASS" || r.state === "FAIL" || r.state === "ACCEPTED" || r.state === "OPTIONAL") c.verified += 1;
    if (["NEEDS_AI_REVIEW", "NOT_CHECKED", "NEEDS_MANUAL_REVIEW", "NEEDS_RUNTIME_TEST", "UNVERIFIED"].includes(r.state)) c.pending += 1;
    if (r.state === "FAIL") c.confirmedFindings += 1;
    categories.set(name, c);
  }
  const visible = [...categories.values()].filter((c) => c.applicable > 0).sort((a, b) => a.name.localeCompare(b.name));
  const hiddenCategories = [...categories.values()].filter((c) => c.applicable === 0).map((c) => c.name);

  const compliance = (prefix: string, provider: string) => {
    const rs = report.results.filter((r) => r.ruleId.startsWith(prefix));
    const titleOf = (id: string) => `${id} ${byId.get(id)?.title ?? ""}`;
    return {
      violations: rs.filter((r) => r.state === "FAIL").map((r) => titleOf(r.ruleId)),
      verified: rs.filter((r) => r.state === "PASS").map((r) => titleOf(r.ruleId)),
      conditional: rs.filter((r) => ["NEEDS_AI_REVIEW", "NOT_CHECKED"].includes(r.state) && byId.get(r.ruleId)?.classification === "conditional").map((r) => titleOf(r.ruleId)),
      notApplicable: rs.filter((r) => r.state === "NOT_APPLICABLE").map((r) => titleOf(r.ruleId)),
      manual: rs.filter((r) => r.state === "NEEDS_MANUAL_REVIEW").map((r) => titleOf(r.ruleId)),
      unsupported: rs.filter((r) => r.state === "NOT_CHECKED").map((r) => titleOf(r.ruleId)),
      policySources: input.policyRows.filter((p) => srcById.get(p.sourceId)?.provider === provider).map((p) => ({ id: p.sourceId, title: srcById.get(p.sourceId)?.title ?? p.sourceId, url: srcById.get(p.sourceId)?.url ?? "", state: p.state, detail: p.detail }))
    };
  };

  const techs = report.manifest.detections.map((d) => d.technology);
  const platforms = ["ios", "android", "web", "backend"].filter((p) => (p === "web" ? techs.some((t) => ["react", "nextjs", "vue", "angular", "svelte"].includes(t)) : p === "backend" ? techs.some((t) => ["nodejs", "nestjs", "express", "python", "fastapi", "django"].includes(t)) : techs.some((t) => [p, "flutter", "react-native", "expo", ...(p === "ios" ? ["swift"] : [])].includes(t))));
  const plan = buildResolutionPlan(report, rules, input.planOptions);
  const openFindings = report.findings.filter((f) => f.state === "FAIL" && !f.exception);
  const criteria = [
    { name: "No open critical or high findings, no open mandatory violations", met: !openFindings.some((f) => f.severity === "critical" || f.severity === "high" || mandatory.has(f.ruleId)), detail: `${openFindings.filter((f) => f.severity === "critical" || f.severity === "high").length} critical/high open` },
    { name: "No open medium findings without an explicit decision", met: !openFindings.some((f) => f.severity === "medium"), detail: `${openFindings.filter((f) => f.severity === "medium").length} medium open` },
    { name: "No regressions or reopened findings", met: !input.changes || (input.changes.regressions.length === 0 && input.changes.reopened.length === 0), detail: input.changes ? `${input.changes.regressions.length} regressions, ${input.changes.reopened.length} reopened` : "no previous audit" },
    { name: "Verification coverage complete for the audit depth", met: status.pendingRules === 0, detail: `${status.pendingRules} applicable rule(s) unverified` },
    ...(report.coverage ? [{ name: "No applicable topic silently skipped", met: report.coverage.complete, detail: `${report.coverage.totals.followUpTopics} topic(s) with unresolved project signals` }] : []),
    { name: "Deferred or budgeted tasks resolved", met: plan.tasks.length === 0 && plan.deferred.every((d) => d.task.priority === "P3" || d.task.priority === "P2" && false), detail: `${plan.tasks.length} planned, ${plan.deferred.length} deferred` }
  ];
  const completion = { done: criteria.every((c) => c.met), criteria };
  const sum = (s: ResultState) => report.summary[s];
  return {
    schema: "qualityguard-report/1",
    meta: { project: report.target.split("/").pop() ?? report.target, technologies: techs, platforms, date: report.generatedAt, scope: input.scope ?? "all applicable rules", version: report.frameworkVersion, profiles: input.profiles ?? [], auditId: input.auditId },
    status: { overall: status.status, message: status.message, pendingRules: status.pendingRules },
    summary: { bySeverity, passed: sum("PASS"), accepted: sum("ACCEPTED"), optional: sum("OPTIONAL"), notApplicable: sum("NOT_APPLICABLE"), unverified: status.pendingRules, releaseBlockers: details.filter((d) => d.releaseBlocker).length, score: report.score },
    coverage: { executed: report.verifiedCoverage.executed, applicable: report.verifiedCoverage.applicable, aiAssisted: report.results.filter((r) => r.source === "ai").length },
    ...(report.coverage ? { topicCoverage: report.coverage } : {}),
    ...(report.gate ? { gate: report.gate } : {}),
    findings: details,
    optional: input.includeOptional ? report.findings.filter((f) => f.state === "OPTIONAL").map((f) => ({ ruleId: f.ruleId, title: byId.get(f.ruleId)?.title ?? f.ruleId, observed: f.observed })) : [],
    plan,
    completion,
    depth: report.depth,
    efficiency: report.efficiency,
    ...(report.resources ? { resources: report.resources } : {}),
    ...(input.context ? { context: input.context } : {}),
    categories: visible,
    hiddenCategories,
    rules: report.results.map((r) => ({ ruleId: r.ruleId, title: byId.get(r.ruleId)?.title ?? r.ruleId, category: categoryOf(r.ruleId), state: r.state, reason: r.reason, source: r.source ?? "none" })),
    compliance: { apple: compliance("APL-", "apple"), google: compliance("GPL-", "google") },
    ...(input.testInventory || input.mutation ? { testQuality: { ...(input.testInventory ? { inventory: input.testInventory } : {}), ...(input.mutation ? { mutation: input.mutation } : {}), assessment: "Measured metrics come from static counting and, when present, an executed mutation run. TQA rule results in the findings list are AI-assisted assessments." } } : {}),
    ...(input.changes ? { changes: input.changes } : {}),
    config: { exceptions: report.exceptions }
  };
}
