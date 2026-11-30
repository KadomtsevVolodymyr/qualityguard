import { z } from "zod";
import type { AuditReport, RuleResult } from "./audit.js";
import type { Rule } from "./rule-schema.js";
import type { SkillInfo } from "./skill-validator.js";
import { readTopics } from "./skill-builder.js";
import { findSignals, signalTokens } from "./agent-plan.js";

export const topicDeclarationSchema = z.object({
  topic: z.string().min(1),
  status: z.enum(["inspected", "skipped", "blocked"]),
  reason: z.string().min(5).optional()
});

export type TopicDeclaration = z.infer<typeof topicDeclarationSchema>;

export type TopicStatus = "COMPLETE" | "PARTIAL" | "NOT_INSPECTED" | "RUNTIME_OR_MANUAL_ONLY" | "SKIPPED_DECLARED" | "BLOCKED_DECLARED" | "CLAIMED_WITHOUT_EVIDENCE";

export interface TopicCoverage {
  skill: string;
  topic: string;
  status: TopicStatus;
  applicable: number;
  completed: number;
  unverified: number;
  runtimeOrManual: number;
  blocked: number;
  signalRules: number;
  unresolvedSignalRules: string[];
  declared?: TopicDeclaration;
  needsFollowUp: boolean;
}

export interface CoverageManifest {
  topics: TopicCoverage[];
  totals: {
    applicableTopics: number;
    complete: number;
    partial: number;
    notInspected: number;
    runtimeOrManualOnly: number;
    declaredSkipped: number;
    declaredBlocked: number;
    claimedWithoutEvidence: number;
    followUpTopics: number;
  };
  rules: { applicable: number; completed: number; unverified: number; runtimeOrManual: number; blocked: number };
  silentOmissions: string[];
  complete: boolean;
}

const strongSignal = 2;
const completedStates = new Set(["PASS", "FAIL", "ACCEPTED", "OPTIONAL"]);
const unverifiedStates = new Set(["NEEDS_AI_REVIEW", "NOT_CHECKED", "UNVERIFIED"]);
const runtimeManualStates = new Set(["NEEDS_RUNTIME_TEST", "NEEDS_MANUAL_REVIEW"]);

function classify(result: RuleResult): "skip" | "completed" | "unverified" | "runtimeOrManual" | "blocked" {
  if (result.state === "NOT_APPLICABLE") return result.source === "ai" ? "completed" : "skip";
  if (completedStates.has(result.state)) return "completed";
  if (runtimeManualStates.has(result.state)) return "runtimeOrManual";
  if (unverifiedStates.has(result.state)) return "unverified";
  return "blocked";
}

export async function buildCoverageManifest(
  report: AuditReport,
  skills: readonly SkillInfo[],
  rules: readonly Rule[],
  declarations: readonly TopicDeclaration[] = [],
  readSource?: (file: string) => Promise<string>
): Promise<CoverageManifest> {
  const found = readSource ? await findSignals(report.manifest.sourceFiles, readSource, rules) : undefined;
  const byId = new Map(rules.map((r) => [r.id, r]));
  const results = new Map(report.results.map((r) => [r.ruleId, r]));
  const declared = new Map(declarations.map((d) => [d.topic, d]));
  const seen = new Set<string>();
  const topics: TopicCoverage[] = [];
  for (const skill of skills) {
    for (const t of await readTopics(skill.path)) {
      if (seen.has(t.name)) continue;
      seen.add(t.name);
      let applicable = 0;
      let completed = 0;
      let unverified = 0;
      let runtimeOrManual = 0;
      let blocked = 0;
      let signalRules = 0;
      const unresolvedSignalRules: string[] = [];
      for (const id of t.rules) {
        const result = results.get(id);
        if (!result) continue;
        const kind = classify(result);
        if (kind === "skip") continue;
        applicable += 1;
        const rule = byId.get(id);
        const hasSignal = rule && found ? signalTokens(rule).filter((tok) => found.has(tok)).length >= strongSignal : false;
        if (hasSignal) signalRules += 1;
        if (kind === "completed") completed += 1;
        else if (kind === "unverified") {
          unverified += 1;
          if (hasSignal) unresolvedSignalRules.push(id);
        } else if (kind === "runtimeOrManual") runtimeOrManual += 1;
        else blocked += 1;
      }
      if (applicable === 0) continue;
      const decl = declared.get(t.name);
      let status: TopicStatus;
      if (unverified === 0 && blocked === 0 && runtimeOrManual === 0) status = "COMPLETE";
      else if (unverified === 0 && blocked === 0) status = completed > 0 ? "COMPLETE" : "RUNTIME_OR_MANUAL_ONLY";
      else if (decl?.status === "skipped" && decl.reason) status = "SKIPPED_DECLARED";
      else if (decl?.status === "blocked" && decl.reason) status = "BLOCKED_DECLARED";
      else if (decl?.status === "inspected" && completed === 0) status = "CLAIMED_WITHOUT_EVIDENCE";
      else status = completed > 0 ? "PARTIAL" : "NOT_INSPECTED";
      const unresolvedSignal = unresolvedSignalRules.length > 0;
      const needsFollowUp = (unresolvedSignal || report.depth === "release" && unverified > 0) && status !== "SKIPPED_DECLARED" && status !== "BLOCKED_DECLARED";
      topics.push({
        skill: skill.name,
        topic: t.name,
        status,
        applicable,
        completed,
        unverified,
        runtimeOrManual,
        blocked,
        signalRules,
        unresolvedSignalRules,
        ...(decl ? { declared: decl } : {}),
        needsFollowUp
      });
    }
  }
  const count = (s: TopicStatus) => topics.filter((t) => t.status === s).length;
  const sum = (pick: (t: TopicCoverage) => number) => topics.reduce((n, t) => n + pick(t), 0);
  const silentOmissions = topics.filter((t) => t.needsFollowUp).map((t) => t.topic);
  const followUpTopics = silentOmissions.length;
  return {
    topics,
    totals: {
      applicableTopics: topics.length,
      complete: count("COMPLETE"),
      partial: count("PARTIAL"),
      notInspected: count("NOT_INSPECTED"),
      runtimeOrManualOnly: count("RUNTIME_OR_MANUAL_ONLY"),
      declaredSkipped: count("SKIPPED_DECLARED"),
      declaredBlocked: count("BLOCKED_DECLARED"),
      claimedWithoutEvidence: count("CLAIMED_WITHOUT_EVIDENCE"),
      followUpTopics
    },
    rules: { applicable: sum((t) => t.applicable), completed: sum((t) => t.completed), unverified: sum((t) => t.unverified), runtimeOrManual: sum((t) => t.runtimeOrManual), blocked: sum((t) => t.blocked) },
    silentOmissions,
    complete: followUpTopics === 0
  };
}

export function remainingTopics(manifest: CoverageManifest): Set<string> {
  return new Set(manifest.topics.filter((t) => t.needsFollowUp).map((t) => t.topic));
}
