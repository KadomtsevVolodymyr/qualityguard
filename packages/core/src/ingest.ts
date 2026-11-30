import { readFile } from "node:fs/promises";
import { isAbsolute, normalize, resolve, sep } from "node:path";
import { z } from "zod";
import { fingerprintOf, redact, type Finding } from "./finding.js";
import type { Rule } from "./rule-schema.js";
import { topicDeclarationSchema, type TopicDeclaration } from "./coverage-manifest.js";

export const agentFindingSchema = z.object({
  ruleId: z.string(),
  state: z.enum(["FAIL", "ACCEPTED", "OPTIONAL", "UNVERIFIED", "NEEDS_RUNTIME_TEST", "NEEDS_MANUAL_REVIEW"]),
  file: z.string().min(1),
  line: z.number().int().positive().optional(),
  quote: z.string().min(3).optional(),
  observed: z.string().min(5),
  evidence: z.string().min(5),
  confidence: z.enum(["high", "medium", "low"]),
  recommendation: z.string().min(5),
  impact: z.object({ category: z.enum(["user", "security", "reliability", "accessibility", "compliance", "maintenance", "none"]), consequence: z.string() }).optional().catch(undefined),
  alternativesChecked: z.string().min(5).optional().catch(undefined)
});

export type AgentFinding = z.infer<typeof agentFindingSchema>;

const resultAliases = (value: unknown): unknown => {
  if (typeof value !== "object" || value === null) return value;
  const o = value as Record<string, unknown>;
  const reason = o.reason ?? o.note ?? o.notes ?? o.why ?? o.evidence ?? o.rationale;
  return reason === undefined ? value : { ...o, reason: typeof reason === "string" && reason.length < 5 ? `${reason} (no detail)` : reason };
};

export const agentResultSchema = z.preprocess(resultAliases, z.object({
  ruleId: z.string(),
  state: z.enum(["PASS", "NOT_APPLICABLE", "ACCEPTED", "UNVERIFIED", "NEEDS_RUNTIME_TEST", "NEEDS_MANUAL_REVIEW"]),
  reason: z.string().min(5)
}));

export interface IngestResult {
  results: Array<{ ruleId: string; state: "PASS" | "NOT_APPLICABLE" | "ACCEPTED" | "UNVERIFIED" | "NEEDS_RUNTIME_TEST" | "NEEDS_MANUAL_REVIEW"; reason: string }>;
  accepted: Finding[];
  downgraded: Finding[];
  rejected: Array<{ index: number; reason: string }>;
  topics: TopicDeclaration[];
}

const normalizeSpace = (s: string) => s.replace(/\s+/g, " ").trim();

export async function ingestAgentFindings(raw: unknown, rules: readonly Rule[], targetRoot: string): Promise<IngestResult> {
  const result: IngestResult = { results: [], accepted: [], downgraded: [], rejected: [], topics: [] };
  let list: unknown[];
  if (Array.isArray(raw)) list = raw;
  else if (typeof raw === "object" && raw !== null && Array.isArray((raw as { findings?: unknown }).findings)) {
    list = (raw as { findings: unknown[] }).findings;
    for (const [i, t] of (((raw as { topics?: unknown[] }).topics) ?? []).entries()) {
      const parsedTopic = topicDeclarationSchema.safeParse(t);
      if (!parsedTopic.success || (parsedTopic.data.status !== "inspected" && !parsedTopic.data.reason)) result.rejected.push({ index: 2000 + i, reason: "invalid topic declaration (skipped and blocked topics need a reason)" });
      else result.topics.push(parsedTopic.data);
    }
    const compactStates = { pass: "PASS", na: "NOT_APPLICABLE", unverified: "UNVERIFIED" } as const;
    for (const t of (((raw as { topics?: unknown[] }).topics) ?? [])) {
      if (typeof t !== "object" || t === null) continue;
      const entry = t as Record<string, unknown>;
      for (const [key, state] of Object.entries(compactStates)) {
        const ids = Array.isArray(entry[key]) ? (entry[key] as unknown[]) : [];
        for (const id of ids) if (typeof id === "string" && rules.some((r) => r.id === id)) result.results.push({ ruleId: id, state, reason: `compact topic result (${String(entry.topic)})` });
      }
    }
    const known = new Set(rules.map((r) => r.id));
    for (const [i, r] of (((raw as { results?: unknown[] }).results) ?? []).entries()) {
      const parsedResult = agentResultSchema.safeParse(r);
      if (!parsedResult.success || !known.has(parsedResult.data.ruleId)) result.rejected.push({ index: 1000 + i, reason: "invalid rule result entry" });
      else result.results.push(parsedResult.data);
    }
  } else {
    result.rejected.push({ index: -1, reason: "payload must be a findings array or {findings, results}" });
    return result;
  }
  const byId = new Map(rules.map((r) => [r.id, r]));
  const root = resolve(targetRoot);
  for (const [index, item] of list.entries()) {
    const parsed = agentFindingSchema.safeParse(item);
    if (!parsed.success) {
      result.rejected.push({ index, reason: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
      continue;
    }
    const f = parsed.data;
    const rule = byId.get(f.ruleId);
    if (!rule) {
      result.rejected.push({ index, reason: `unknown rule ${f.ruleId}` });
      continue;
    }
    const full = resolve(root, normalize(isAbsolute(f.file) ? f.file.slice(root.length + 1) : f.file));
    if (full !== root && !full.startsWith(root + sep)) {
      result.rejected.push({ index, reason: "file path escapes the project root" });
      continue;
    }
    let state = f.state;
    let confidence: Finding["confidence"] = f.confidence;
    let note = "";
    const text = await readFile(full, "utf8").catch(() => undefined);
    if (state === "FAIL") {
      if (text === undefined) {
        state = "UNVERIFIED";
        note = "cited file does not exist";
      } else if (f.line === undefined || f.quote === undefined) {
        state = "UNVERIFIED";
        note = "FAIL requires a line number and a verbatim quote";
      } else {
        const lines = text.split(/\r?\n/);
        if (f.line > lines.length) {
          state = "UNVERIFIED";
          note = "cited line is beyond the end of the file";
        } else {
          const window = normalizeSpace(lines.slice(Math.max(0, f.line - 4), f.line + 3).join(" "));
          if (!window.includes(normalizeSpace(f.quote))) {
            state = "UNVERIFIED";
            note = "quote not found near the cited line";
          }
        }
      }
    }
    if (state !== "FAIL" && f.state === "FAIL") confidence = "low";
    if ((state === "ACCEPTED" || state === "OPTIONAL") && (rule.classification === "mandatory" || rule.severity === "critical")) {
      state = "UNVERIFIED";
      note = "agents cannot accept mandatory or critical rules; record a human decision with approval evidence";
    }
    if ((state === "ACCEPTED" || state === "OPTIONAL") && text === undefined) {
      state = "UNVERIFIED";
      note = "cited file does not exist";
    }
    const location = { file: f.file, ...(f.line !== undefined ? { line: f.line } : {}) };
    const finding: Finding = {
      fingerprint: fingerprintOf(rule.id, location, f.observed),
      ruleId: rule.id,
      skillIds: [],
      state,
      severity: rule.severity,
      remediationRisk: rule.fixRisk,
      confidence,
      location,
      expected: rule.acceptanceCriteria[0] ?? rule.intent,
      observed: redact(note ? `${f.observed} [evidence check: ${note}]` : f.observed),
      evidence: redact(f.evidence),
      applicability: "evaluated by AI agent",
      recommendation: redact(f.recommendation),
      aiAssisted: true,
      ...(f.impact ? { impactClaim: { category: f.impact.category, consequence: redact(f.impact.consequence) } } : {}),
      ...(f.alternativesChecked ? { alternativesChecked: redact(f.alternativesChecked) } : {})
    };
    (note ? result.downgraded : result.accepted).push(finding);
  }
  return result;
}
