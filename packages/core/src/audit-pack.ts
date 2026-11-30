import type { AgentPlan, QueueItem } from "./agent-plan.js";
import type { Rule } from "./rule-schema.js";

export interface AuditPack {
  batch: number;
  part: number;
  topics: string[];
  text: string;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}...` : s);
const strongSignal = 1;

function ruleCard(rule: Rule, signalHits: number): string {
  const head = `- ${rule.id} [${rule.severity[0]}${rule.classification === "mandatory" ? "!" : ""}] ${rule.title}`;
  const fail = rule.audit?.failSignals ?? rule.checks;
  if (signalHits < strongSignal) return `${head}\n  fail: ${clip(fail.join("; "), 170)}`;
  const ok = [...(rule.audit?.validEquivalents ?? []), ...rule.exceptions];
  return `${head}\n  fail: ${clip(fail.join("; "), 240)}${ok.length > 0 ? `\n  ok: ${clip(ok.join("; "), 180)}` : ""}`;
}

export function packInstructions(): string {
  return [
    "# Audit pack",
    "This file is self-contained: do not open skill, protocol or rule files. Read the project source once, then answer the topics below in order.",
    "Report a finding only when the code proves a violation that has a concrete consequence, after checking shared wrappers, global handlers, configuration and equivalent implementations. Zero findings is a valid result. Do not report preferences, theoretical hardening or trivial hygiene. One finding per root cause: pick the most specific rule.",
    "Severity letters: c critical, h high, m medium, l low, i informational; ! mandatory.",
    "Output one JSON file: {\"findings\":[...],\"topics\":[...]}.",
    "finding: {\"ruleId\",\"state\":\"FAIL\",\"file\",\"line\",\"quote\" (verbatim from that line),\"observed\",\"evidence\",\"confidence\":\"high|medium|low\",\"recommendation\",\"impact\":{\"category\":\"user|security|reliability|accessibility|compliance|maintenance|none\",\"consequence\"},\"alternativesChecked\" (what you searched to rule out an existing solution)}. Keep each text field under 25 words.",
    "topic: {\"topic\",\"status\":\"inspected|skipped|blocked\",\"reason\" (required unless inspected),\"pass\":[ruleIds],\"na\":[ruleIds],\"unverified\":[ruleIds]}. List only ids; no per-rule explanations. Every topic in this pack must appear. A rule you did not actually check goes into unverified, never into pass. Decide pass, na or a finding for every rule the source, configuration or metadata files can answer; use unverified only when the answer needs running the app, a store or cloud console, or files that are not in the project.",
    ""
  ].join("\n");
}

export function buildAuditPacks(plan: AgentPlan, rules: readonly Rule[], maxChars = 45000): AuditPack[] {
  const byId = new Map(rules.map((r) => [r.id, r]));
  const topics = new Map(plan.skills.flatMap((s) => s.topics.map((t) => [t.topic, t] as const)));
  const section = (item: QueueItem): string => {
    const topic = topics.get(item.topic);
    const cards = (topic?.rules ?? []).flatMap((r) => {
      const rule = byId.get(r.id);
      return rule ? [ruleCard(rule, r.signalHits)] : [];
    });
    return `## ${item.topic}${item.mustInspect ? " (must inspect)" : ""}\n${cards.join("\n")}\n`;
  };
  const batches = [...new Set(plan.queue.map((q) => q.batch))].sort((a, b) => a - b);
  const packs: AuditPack[] = [];
  for (const batch of batches) {
    let part = 0;
    let text = packInstructions();
    let names: string[] = [];
    for (const item of plan.queue.filter((q) => q.batch === batch)) {
      const next = section(item);
      if (names.length > 0 && text.length + next.length > maxChars) {
        packs.push({ batch, part, topics: names, text });
        part += 1;
        text = "# Audit pack (continued)\n";
        names = [];
      }
      text += next;
      names.push(item.topic);
    }
    if (names.length > 0) packs.push({ batch, part, topics: names, text });
  }
  return packs;
}
