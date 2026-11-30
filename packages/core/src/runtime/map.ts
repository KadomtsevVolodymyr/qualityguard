import type { AgentResult } from "../audit.js";
import { redact } from "../finding.js";
import type { Rule } from "../rule-schema.js";
import type { RuntimeResult } from "./types.js";

export function mapRuntimeResults(results: readonly RuntimeResult[], rules: readonly Pick<Rule, "id">[]): AgentResult[] {
  const known = new Set(rules.map((r) => r.id));
  const byRule = new Map<string, RuntimeResult[]>();
  for (const r of results) {
    for (const id of r.ruleIds) {
      if (!known.has(id)) continue;
      const list = byRule.get(id) ?? [];
      list.push(r);
      byRule.set(id, list);
    }
  }
  const out: AgentResult[] = [];
  for (const [ruleId, list] of byRule) {
    const failed = list.filter((r) => r.state === "FAIL");
    const blockedOnes = list.filter((r) => r.state === "BLOCKED");
    const partial = list.filter((r) => r.partial === true);
    const summary = (items: RuntimeResult[]): string => items.map((r) => `${r.checkId}: ${r.evidence}`).join(" | ");
    if (failed.length > 0) {
      out.push({ ruleId, state: "NEEDS_RUNTIME_TEST", reason: redact(`Runtime check failed, needs fix and re-test. ${summary(failed)}`).slice(0, 800) });
    } else if (blockedOnes.length > 0) {
      out.push({ ruleId, state: "NEEDS_RUNTIME_TEST", reason: redact(`Runtime check blocked. ${summary(blockedOnes)}`).slice(0, 800) });
    } else if (partial.length > 0) {
      out.push({ ruleId, state: "NEEDS_RUNTIME_TEST", reason: redact(`Runtime check passed with partial coverage. ${summary(partial)}`).slice(0, 800) });
    } else {
      out.push({ ruleId, state: "PASS", reason: redact(`Runtime verified. ${summary(list)}`).slice(0, 800) });
    }
  }
  return out;
}
