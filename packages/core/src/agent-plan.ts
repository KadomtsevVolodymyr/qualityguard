import { join } from "node:path";
import type { AuditReport } from "./audit.js";
import type { ResourceDiagnostics } from "./scan.js";
import type { Rule } from "./rule-schema.js";
import type { SkillInfo } from "./skill-validator.js";
import { readTopics } from "./skill-builder.js";

export type ModelTier = "light" | "capable";

const capablePrefixes = new Set(["SEC", "SUP", "AUT", "ATZ", "SES", "PRV", "PAY", "SUB", "APL", "GPL"]);

export interface PlanRule {
  id: string;
  state: string;
  tier: ModelTier;
  signalHits: number;
}

export interface PlanTopic {
  topic: string;
  file: string;
  rules: PlanRule[];
}

export interface PlanSkill {
  skill: string;
  path: string;
  tier: ModelTier;
  suggestedModel?: string;
  topics: PlanTopic[];
}

export interface QueueItem {
  skill: string;
  topic: string;
  file: string;
  signalRules: number;
  totalRules: number;
  mustInspect: boolean;
  batch: number;
}

export interface AgentPlanOptions {
  onlyTopics?: ReadonlySet<string>;
  batches?: number;
}

export interface AgentPlan {
  target: string;
  depth: string;
  technologies: string[];
  capabilities: string[];
  deterministicAlreadyVerified: number;
  pendingRules: number;
  budget: { maxAiRequests?: number; note: string };
  queue: QueueItem[];
  skills: PlanSkill[];
  instructions: string;
  resources?: ResourceDiagnostics;
}

export interface RoutingConfig {
  light?: string | undefined;
  capable?: string | undefined;
}

export function tierOf(rule: Rule): ModelTier {
  const prefix = rule.id.split("-")[0] ?? "";
  return capablePrefixes.has(prefix) || rule.severity === "critical" || rule.classification === "mandatory" ? "capable" : "light";
}

const stop = new Set(["identifiers", "Dart", "Swift", "Kotlin", "React", "Android", "Compose", "Flutter", "native", "files", "config", "configuration", "constructor", "handler", "handlers", "function", "functions", "service", "services", "client", "server", "application", "project", "source", "string", "strings", "request", "requests", "response", "should", "where", "which", "usage", "using", "check", "other"]);

export function signalTokens(rule: Rule): string[] {
  const text = (rule.audit?.discover ?? []).join(" ");
  const tokens = new Set<string>();
  for (const m of text.matchAll(/[A-Za-z_][A-Za-z0-9_.]{4,}/g)) {
    const tok = m[0].replace(/\.$/, "");
    if (!stop.has(tok) && /[A-Z_.(]|[a-z]{6,}/.test(tok)) tokens.add(tok);
  }
  return [...tokens].slice(0, 40);
}

export async function findSignals(files: readonly string[], readSource: (file: string) => Promise<string>, rules: readonly Rule[]): Promise<Set<string>> {
  const pending = new Set<string>();
  for (const rule of rules) for (const tok of signalTokens(rule)) pending.add(tok);
  const found = new Set<string>();
  for (const file of files) {
    if (pending.size === 0) break;
    const text = await readSource(file).catch(() => "");
    if (text === "") continue;
    for (const tok of pending) {
      if (!text.includes(tok)) continue;
      found.add(tok);
      pending.delete(tok);
    }
  }
  return found;
}

export async function buildAgentPlan(report: AuditReport, skills: readonly SkillInfo[], rules: readonly Rule[], routing: RoutingConfig = {}, maxAiRequests?: number, readSource?: (file: string) => Promise<string>, options: AgentPlanOptions = {}): Promise<AgentPlan> {
  const found = readSource ? await findSignals(report.manifest.sourceFiles, readSource, rules) : undefined;
  const byId = new Map(rules.map((r) => [r.id, r]));
  const state = new Map(report.results.map((r) => [r.ruleId, r.state]));
  const pendingStates = new Set(["NEEDS_AI_REVIEW", "NEEDS_RUNTIME_TEST", "NEEDS_MANUAL_REVIEW"]);
  const out: PlanSkill[] = [];
  let pendingRules = 0;
  for (const skill of skills) {
    const topics = await readTopics(skill.path);
    const effective = topics.length > 0 ? topics : [{ name: "all", summary: skill.name, rules: skill.rules }];
    const planTopics: PlanTopic[] = [];
    for (const t of effective) {
      if (options.onlyTopics && !options.onlyTopics.has(t.name)) continue;
      const planRules: PlanRule[] = t.rules
        .filter((id) => pendingStates.has(state.get(id) ?? ""))
        .map((id) => {
          const rule = byId.get(id);
          const hits = rule && found ? signalTokens(rule).filter((tok) => found.has(tok)).length : 0;
          return { id, state: state.get(id) as string, tier: rule ? tierOf(rule) : ("light" as ModelTier), signalHits: hits };
        })
        .sort((x, y) => y.signalHits - x.signalHits || x.id.localeCompare(y.id));
      if (planRules.length === 0) continue;
      pendingRules += planRules.length;
      planTopics.push({ topic: t.name, file: join(skill.path, "references", `rules-${t.name}.md`), rules: planRules });
    }
    if (planTopics.length === 0) continue;
    const tier: ModelTier = planTopics.some((t) => t.rules.some((r) => r.tier === "capable")) ? "capable" : "light";
    const model = routing[tier];
    out.push({ skill: skill.name, path: skill.path, tier, ...(model ? { suggestedModel: model } : {}), topics: planTopics });
  }
  const queue: QueueItem[] = out
    .flatMap((skill) => skill.topics.map((t) => ({ skill: skill.skill, topic: t.topic, file: t.file, signalRules: t.rules.filter((r) => r.signalHits >= 2).length, totalRules: t.rules.length, mustInspect: t.rules.some((r) => r.signalHits >= 2), batch: 0 })))
    .sort((a, b) => Number(b.mustInspect) - Number(a.mustInspect) || b.signalRules - a.signalRules || a.topic.localeCompare(b.topic));
  const batches = Math.max(1, options.batches ?? 1);
  queue.forEach((item, i) => {
    item.batch = i % batches;
  });
  const deterministic = report.results.filter((r) => r.source === "validator").length;
  return {
    target: report.target,
    depth: report.depth,
    technologies: report.manifest.detections.map((d) => d.technology),
    capabilities: report.manifest.capabilities.map((c) => c.name),
    deterministicAlreadyVerified: deterministic,
    pendingRules,
    budget: { ...(maxAiRequests !== undefined ? { maxAiRequests } : {}), note: "Open topic files only for topics that match code present in the project. Rules you do not inspect stay UNVERIFIED; never report them as PASS." },
    queue,
    skills: out,
    instructions: "Work through `queue` in order: every item with mustInspect=true must be opened and each of its rules answered (finding or result). Declare every queue topic in the output `topics` array as inspected, skipped (with reason) or blocked (with reason); a mustInspect topic that is neither inspected nor declared is reported as a silent omission. Items share a `batch` number so parallel agents can split the queue. For each skill: read SKILL.md, then only the topic rule files you need. Audit per references/audit-protocol.md. Return {findings, results} JSON per references/finding-format.md, then run: qualityguard audit <path> --agent-findings <file>"
  };
}
