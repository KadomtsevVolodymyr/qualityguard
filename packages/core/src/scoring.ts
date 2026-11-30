import type { Finding } from "./finding.js";
import type { Severity } from "./rule-schema.js";

export const severityWeight: Record<Severity, number> = { critical: 25, high: 12, medium: 5, low: 2, informational: 0.5 };
export const confidenceFactor: Record<Finding["confidence"], number> = { confirmed: 1, high: 1, medium: 0.7, low: 0.4, unknown: 0.3 };

export interface Score {
  score: number;
  ceilingReason?: string;
  penalties: number;
}

export function computeScore(findings: readonly Finding[]): Score {
  const active = findings.filter((f) => f.state === "FAIL" && !f.exception);
  const penalties = active.reduce((sum, f) => sum + severityWeight[f.severity] * confidenceFactor[f.confidence], 0);
  let score = Math.max(0, Math.round(100 - penalties));
  let ceilingReason: string | undefined;
  if (active.some((f) => f.severity === "critical") && score > 49) {
    score = 49;
    ceilingReason = "critical finding caps the score at 49";
  } else if (active.some((f) => f.severity === "high") && score > 79) {
    score = 79;
    ceilingReason = "high finding caps the score at 79";
  }
  return { score, penalties: Math.round(penalties * 10) / 10, ...(ceilingReason ? { ceilingReason } : {}) };
}
