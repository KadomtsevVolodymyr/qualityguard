import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { discoverProject, discoveryBytesOf, type ProjectManifest } from "./discovery.js";
import { ReadLimitError, createBoundedReader, memoryUsage, type ResourceDiagnostics, type ScanSummary } from "./scan.js";
import { evaluateApplicability } from "./applicability.js";
import { assignStableFingerprints, dedupeFindings, fingerprintOf, redact, type Finding, type ResultState } from "./finding.js";
import { validateReferences, type Source } from "./sources.js";
import { loadRegistry } from "./registry-cache.js";
import { builtinValidators, type StaticValidator, type ValidatorHit } from "./validators/index.js";
import type { Rule } from "./rule-schema.js";
import { activeExceptionFor, defaultConfig, scanSettingsOf, selectRules, validateConfig, type QualityGuardConfig } from "./config.js";
import { computeScore, type Score } from "./scoring.js";
import { depthRuleFilter, type AuditDepth } from "./project-context.js";
import { entryIsValid, fileSignature, listSignature, type ResultCache } from "./cache.js";
import type { SuppressedFinding, GateSummary } from "./finding-gate.js";
import type { CoverageManifest } from "./coverage-manifest.js";
import { projectFiles } from "./validators/server-files.js";

export interface RuleResult {
  ruleId: string;
  state: ResultState;
  reason: string;
  source?: "validator" | "ai";
}

export interface AuditReport {
  generatedAt: string;
  frameworkVersion: string;
  target: string;
  manifest: ProjectManifest;
  results: RuleResult[];
  findings: Finding[];
  summary: Record<ResultState, number>;
  verifiedCoverage: { executed: number; applicable: number };
  stalePolicySources: string[];
  depth: AuditDepth;
  efficiency: Efficiency;
  resources?: ResourceDiagnostics;
  score: Score;
  coverage?: CoverageManifest;
  suppressed?: SuppressedFinding[];
  gate?: GateSummary;
  configErrors: string[];
  exceptions: Array<{ ruleId: string; owner: string; justification: string; expires: string; findings: number }>;
}

export interface AuditOptions {
  frameworkRoot: string;
  target: string;
  now?: Date;
  validators?: readonly StaticValidator[];
  maxPolicyAgeDays?: number;
  registryCacheFile?: string;
  config?: QualityGuardConfig;
  profiles?: string[];
  depth?: AuditDepth;
  changedFiles?: string[];
  cache?: ResultCache;
  fullAudit?: boolean;
  budget?: { maxDurationMs?: number; maxParallel?: number; maxAiRequests?: number; maxRuntimeMs?: number };
  usage?: { aiMs?: number; tokens?: number; requests?: number; costUsd?: number };
}

export interface Efficiency {
  measured: { totalMs: number; registryLoadMs: number; discoveryMs: number; staticMs: number; filesIndexed: number; uniqueFilesRead: number; readCalls: number; duplicateReadsAvoided: number; applicableRules: number; executedRules: number; cachedResults: number; cacheHitRate: number | null; budgetExhaustedRules: number; parallelism: number };
  reportedByEnvironment: { aiMs?: number; tokens?: number; requests?: number; costUsd?: number };
  unavailable: string[];
  fullAudit: boolean;
  note: string;
}

export const emptySummary = (): Record<ResultState, number> => ({
  PASS: 0,
  FAIL: 0,
  NOT_APPLICABLE: 0,
  NOT_CHECKED: 0,
  UNVERIFIED: 0,
  NEEDS_RUNTIME_TEST: 0,
  NEEDS_MANUAL_REVIEW: 0,
  NEEDS_AI_REVIEW: 0,
  ACCEPTED: 0,
  OPTIONAL: 0,
  BLOCKED: 0,
  ERROR: 0
});

export async function runAudit(options: AuditOptions): Promise<AuditReport> {
  const target = resolve(options.target);
  const now = options.now ?? new Date();
  const validators = options.validators ?? builtinValidators;
  const loadStart = Date.now();
  const config = options.config ?? defaultConfig();
  const registry = await loadRegistry(options.frameworkRoot, options.fullAudit ? undefined : options.registryCacheFile);
  const { rules: allRules, sources, skills } = registry;
  const referenceErrors = validateReferences(allRules, sources);
  const ruleErrors = registry.errors;
  const sourceErrors: string[] = [];
  const configErrors = validateConfig(config, allRules, now);
  const depth = options.depth ?? "standard";
  const rules = selectRules(allRules, config, options.profiles ?? []).filter((r) => depthRuleFilter(depth, r.severity, r.classification, r.id.split("-")[0] ?? ""));
  const registryErrors = [...ruleErrors, ...sourceErrors, ...referenceErrors];
  if (registryErrors.length > 0) throw new Error(`Rule registry is invalid:\n${registryErrors.slice(0, 10).join("\n")}`);

  const registryLoadMs = Date.now() - loadStart;
  const startedAt = Date.now();
  const scanSettings = scanSettingsOf(config);
  const discovered = await discoverProject(target, scanSettings);
  const discoveryMs = Date.now() - startedAt;
  const excluded = config.audit.excludePaths;
  const reader = createBoundedReader(target, scanSettings.limits);
  const changed = depth === "incremental" && options.changedFiles ? new Set(options.changedFiles) : undefined;
  const manifest = { ...discovered, sourceFiles: discovered.sourceFiles.filter((f) => changed === undefined || changed.has(f)), excludePaths: excluded, ...(changed ? { onlyFiles: [...changed] } : {}) };
  const skillsByRule = new Map<string, string[]>();
  for (const skill of skills) for (const id of skill.rules) skillsByRule.set(id, [...(skillsByRule.get(id) ?? []), skill.name]);

  const results: RuleResult[] = [];
  let findings: Finding[] = [];
  const sharedRead = (relative: string): Promise<string> => reader.read(relative);
  const queue: Array<{ rule: Rule; matching: StaticValidator[]; applicability: string }> = [];
  for (const rule of rules) {
    if (rule.status !== "active") {
      results.push({ ruleId: rule.id, state: "NOT_CHECKED", reason: `rule status is ${rule.status}` });
      continue;
    }
    const applicability = evaluateApplicability(rule, manifest);
    if (applicability.status === "not-applicable") {
      results.push({ ruleId: rule.id, state: "NOT_APPLICABLE", reason: applicability.reason });
      continue;
    }
    if (applicability.status === "unknown") {
      results.push({ ruleId: rule.id, state: "NEEDS_MANUAL_REVIEW", reason: applicability.reason });
      continue;
    }
    const matching = validators.filter((v) => v.ruleId === rule.id && v.supports(manifest));
    if (matching.length === 0) {
      const ai = rule.implementationStatus === "ai-instructed" || rule.implementationStatus === "ai-evaluated";
      const state: ResultState = rule.implementationStatus === "manual-only" ? "NEEDS_MANUAL_REVIEW" : ai ? (rule.audit?.mode === "runtime" ? "NEEDS_RUNTIME_TEST" : "NEEDS_AI_REVIEW") : "NOT_CHECKED";
      results.push({ ruleId: rule.id, state, reason: ai ? `agent-executable instructions available (audit mode ${rule.audit?.mode})` : "no executable validator or audit instructions for this rule" });
      continue;
    }
    queue.push({ rule, matching, applicability: applicability.reason });
  }

  const priorityOf = (r: Rule) => (/^(SEC|SUP|AUT|ATZ|SES|PRV|DAT|STO|APL|GPL)$/.test(r.id.split("-")[0] ?? "") ? 0 : r.classification === "mandatory" ? 1 : 2);
  queue.sort((x, y) => priorityOf(x.rule) - priorityOf(y.rule) || x.rule.id.localeCompare(y.rule.id));
  const listing = await projectFiles({ manifest, readFile: sharedRead });
  const listSig = listSignature([...manifest.sourceFiles, "|", ...listing], manifest.detections.map((d) => d.technology));
  const staticStart = Date.now();
  const deadline = options.budget?.maxDurationMs !== undefined ? staticStart + options.budget.maxDurationMs : undefined;
  const parallelism = Math.max(1, options.budget?.maxParallel ?? 4);
  const resultOf = new Map<string, { result: RuleResult; findings: Finding[] }>();
  let cachedResults = 0;
  let validatorInvocations = 0;
  let budgetExhausted = 0;
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      const item = queue[cursor];
      cursor += 1;
      if (!item) break;
      const { rule, matching } = item;
      if (deadline !== undefined && Date.now() > deadline) {
        budgetExhausted += 1;
        resultOf.set(rule.id, { result: { ruleId: rule.id, state: "NOT_CHECKED", reason: "audit time budget exhausted before this rule ran; not verified" }, findings: [] });
        continue;
      }
      const hits: ValidatorHit[] = [];
      const blocked = new Map<string, string>();
      let failed: string | undefined;
      for (const validator of matching) {
        const key = `${validator.ruleId}|${validator.adapter}|${rule.version}`;
        validatorInvocations += 1;
        const entry = depth === "incremental" ? undefined : options.cache?.entries[key];
        if (!options.fullAudit && entry && (await entryIsValid(entry, target, listSig, rule.id, now))) {
          hits.push(...entry.hits);
          cachedResults += 1;
          continue;
        }
        const reads = new Set<string>();
        try {
          const own = await validator.run({ manifest, readFile: (p: string) => (reads.add(p), sharedRead(p)) });
          hits.push(...own);
          let blockedHere = false;
          for (const p of reads) {
            const why = reader.unverifiedReason(p);
            if (why) {
              blocked.set(p, why);
              blockedHere = true;
            }
          }
          if (options.cache && depth !== "incremental" && !blockedHere) {
            const sigs: Record<string, string> = {};
            for (const p of reads) sigs[p] = await fileSignature(target, p);
            options.cache.entries[key] = { at: now.toISOString(), listSig, reads: sigs, hits: own };
          }
        } catch (error) {
          if (error instanceof ReadLimitError) {
            blocked.set(error.path, error.reason);
            continue;
          }
          failed = redact((error as Error).message);
          break;
        }
      }
      if (failed !== undefined) {
        resultOf.set(rule.id, { result: { ruleId: rule.id, state: "ERROR", reason: failed }, findings: [] });
        continue;
      }
      const ruleFindings = hits.map((hit) => toFinding(rule, skillsByRule.get(rule.id) ?? [], hit, item.applicability));
      const unique = dedupeFindings(ruleFindings);
      resultOf.set(rule.id, {
        findings: unique,
        result: unique.length > 0 ? { ruleId: rule.id, state: "FAIL", reason: `${unique.length} finding(s)`, source: "validator" } : blocked.size > 0 ? { ruleId: rule.id, state: "UNVERIFIED", source: "validator", reason: `${blocked.size} file(s) could not be analyzed within the configured resource limits, so this check is unverified: ${[...blocked].slice(0, 3).map(([f, why]) => `${f} (${why})`).join("; ")}${blocked.size > 3 ? "; ..." : ""}` } : { ruleId: rule.id, state: "PASS", source: "validator", reason: `static checks for ${matching.map((v) => v.adapter).join(", ")} found no violations in ${changed ? `${manifest.sourceFiles.length} changed file(s) only` : "the indexed files"} (does not prove runtime behavior)` }
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallelism, Math.max(1, queue.length)) }, worker));
  const staticMs = Date.now() - staticStart;
  for (const item of queue) {
    const done = resultOf.get(item.rule.id);
    if (!done) continue;
    results.push(done.result);
    findings.push(...done.findings);
  }

  findings = assignStableFingerprints(findings);
  const exceptionUse = new Map<string, number>();
  for (const f of findings) {
    const ex = activeExceptionFor(config, f.ruleId, f.location?.file, now);
    if (!ex) continue;
    f.exception = { owner: ex.owner, justification: ex.justification, expires: ex.expires };
    exceptionUse.set(ex.ruleId, (exceptionUse.get(ex.ruleId) ?? 0) + 1);
  }
  const summary = emptySummary();
  for (const r of results) summary[r.state] += 1;
  const executed = summary.PASS + summary.FAIL + summary.ACCEPTED + summary.OPTIONAL;
  const applicable = results.length - summary.NOT_APPLICABLE;
  const maxAge = options.maxPolicyAgeDays ?? 90;
  const stalePolicySources = staleSources(sources, now, config.compliance.maxPolicyAgeDays ?? maxAge);

  const readerStats = reader.stats();
  const resources: ResourceDiagnostics = {
    scan: discovered.scan as ScanSummary,
    io: { ...readerStats, discoveryBytesRead: discoveryBytesOf(discovered) },
    memory: memoryUsage(),
    unavailable: ["planningMs (recorded by the plan command)", ...(discovered.scan?.unavailable ?? [])]
  };
  return {
    generatedAt: now.toISOString(),
    frameworkVersion: (await readFile(join(options.frameworkRoot, "VERSION"), "utf8")).trim(),
    target,
    manifest,
    results,
    findings,
    summary,
    verifiedCoverage: { executed, applicable },
    stalePolicySources,
    depth,
    resources,
    efficiency: {
      measured: {
        totalMs: Date.now() - startedAt + registryLoadMs,
        registryLoadMs,
        discoveryMs,
        staticMs,
        filesIndexed: manifest.sourceFiles.length,
        uniqueFilesRead: readerStats.filesRead,
        readCalls: readerStats.readCalls,
        duplicateReadsAvoided: readerStats.cacheHits,
        applicableRules: results.length - summary.NOT_APPLICABLE,
        executedRules: queue.length - budgetExhausted,
        cachedResults,
        cacheHitRate: validatorInvocations === 0 ? null : Math.round((cachedResults / validatorInvocations) * 100) / 100,
        budgetExhaustedRules: budgetExhausted,
        parallelism
      },
      reportedByEnvironment: options.usage ?? {},
      unavailable: ["aiAnalysisMs", "runtimeMs", "tokens", "costUsd"].filter((k) => !(options.usage && k in (options.usage as Record<string, unknown>)) && !(k === "aiAnalysisMs" && options.usage?.aiMs !== undefined)),
      fullAudit: options.fullAudit === true,
      note: "Measured values come from this run. Token usage, AI time and cost are reported only when the executing environment supplies them; they are never estimated."
    },
    score: computeScore(findings),
    configErrors,
    exceptions: config.exceptions.filter((e) => exceptionUse.has(e.ruleId)).map((e) => ({ ruleId: e.ruleId, owner: e.owner, justification: e.justification, expires: e.expires, findings: exceptionUse.get(e.ruleId) ?? 0 }))
  };
}

function staleSources(sources: readonly Source[], now: Date, maxAgeDays: number): string[] {
  return sources
    .filter((s) => ["apple", "google-play", "google"].includes(s.provider) && s.category !== "design-guidance")
    .filter((s) => !s.verifiedOn || (now.getTime() - new Date(`${s.verifiedOn}T00:00:00Z`).getTime()) / 86_400_000 > maxAgeDays)
    .map((s) => s.id);
}

function toFinding(rule: Rule, skillIds: string[], hit: { location: { file: string; line?: number }; observed: string; evidence: string; confidence: Finding["confidence"] }, applicability: string): Finding {
  return {
    fingerprint: fingerprintOf(rule.id, hit.location, hit.observed),
    ruleId: rule.id,
    skillIds,
    state: "FAIL",
    severity: rule.severity,
    remediationRisk: rule.fixRisk,
    confidence: hit.confidence,
    location: hit.location,
    expected: rule.acceptanceCriteria[0] ?? rule.intent,
    observed: redact(hit.observed),
    evidence: redact(hit.evidence),
    applicability,
    recommendation: rule.remediation.template ?? rule.checks[0] ?? rule.intent,
    aiAssisted: false
  };
}

export interface AgentResult {
  ruleId: string;
  state: "PASS" | "NOT_APPLICABLE" | "ACCEPTED" | "UNVERIFIED" | "NEEDS_RUNTIME_TEST" | "NEEDS_MANUAL_REVIEW";
  reason: string;
  source?: "ai" | "validator";
}

export function mergeAgentFindings(report: AuditReport, agentFindings: readonly Finding[], agentResults: readonly AgentResult[] = []): AuditReport {
  const actionable = agentFindings.filter((f) => f.state === "FAIL" || f.state === "ACCEPTED" || f.state === "OPTIONAL");
  const findings = assignStableFingerprints(dedupeFindings([...report.findings, ...actionable]));
  const results = report.results.map((r) => ({ ...r }));
  const pending = (s: ResultState) => s === "NEEDS_AI_REVIEW" || s === "NOT_CHECKED" || s === "NEEDS_MANUAL_REVIEW" || s === "NEEDS_RUNTIME_TEST" || s === "UNVERIFIED";
  for (const f of agentFindings) {
    const r = results.find((x) => x.ruleId === f.ruleId);
    if (!r || r.state === "NOT_APPLICABLE") continue;
    if (f.state === "FAIL") {
      r.state = "FAIL";
      r.source = "ai";
      r.reason = "AI-assisted finding with machine-verified evidence";
    } else if ((f.state === "ACCEPTED" || f.state === "OPTIONAL") && pending(r.state)) {
      r.state = f.state;
      r.source = "ai";
      r.reason = `agent classified as ${f.state}: ${f.observed}`;
    } else if (pending(r.state)) {
      r.state = f.state;
      r.reason = `agent reported ${f.state}: ${f.observed}`;
    }
  }
  const aiPassable = (s: ResultState) => s === "NEEDS_AI_REVIEW" || s === "NOT_CHECKED" || s === "UNVERIFIED";
  for (const a of agentResults) {
    const r = results.find((x) => x.ruleId === a.ruleId);
    if (!r || r.state === "FAIL" || r.state === "NOT_APPLICABLE" || r.state === "PASS" && r.source === "validator" && a.source !== "validator") continue;
    if ((a.state === "PASS" || a.state === "ACCEPTED") && a.source !== "validator" && !aiPassable(r.state)) continue;
    if (pending(r.state) || r.state === "PASS") {
      r.state = a.state;
      r.source = a.source ?? "ai";
      r.reason = `AI-assisted: ${a.reason}`;
    }
  }
  const summary = emptySummary();
  for (const r of results) summary[r.state] += 1;
  const executed = summary.PASS + summary.FAIL + summary.ACCEPTED + summary.OPTIONAL;
  return { ...report, findings, results, summary, score: computeScore(findings), verifiedCoverage: { executed, applicable: results.length - summary.NOT_APPLICABLE } };
}

export type OverallStatus = "No actionable issues" | "Minor improvements recommended" | "Action required" | "Critical issues detected" | "Insufficient verification";

export function overallStatus(report: AuditReport, mandatoryRuleIds: ReadonlySet<string>): { status: OverallStatus; pendingRules: number; message: string } {
  const open = report.findings.filter((f) => f.state === "FAIL" && !f.exception);
  const pendingStates: ResultState[] = ["NEEDS_AI_REVIEW", "NOT_CHECKED", "NEEDS_MANUAL_REVIEW", "NEEDS_RUNTIME_TEST", "UNVERIFIED", "BLOCKED", "ERROR"];
  const pendingRules = report.results.filter((r) => pendingStates.includes(r.state)).length;
  const noIssues = "No actionable issues detected. The verified implementation satisfies the applicable quality requirements. No further changes are recommended within the audited scope.";
  if (open.some((f) => f.severity === "critical")) return { status: "Critical issues detected", pendingRules, message: "At least one critical finding is confirmed." };
  if (open.some((f) => f.severity === "high" || f.severity === "medium" || mandatoryRuleIds.has(f.ruleId))) return { status: "Action required", pendingRules, message: "Confirmed high or medium findings or mandatory requirement violations need action." };
  if (open.length > 0) return { status: "Minor improvements recommended", pendingRules, message: "Only confirmed low-impact findings remain." };
  if (pendingRules > 0) return { status: "Insufficient verification", pendingRules, message: `${pendingRules} applicable rule(s) were not verified (pending AI review, runtime or manual verification). No defects are confirmed, but this is not a verified success.` };
  return { status: "No actionable issues", pendingRules, message: noIssues };
}
