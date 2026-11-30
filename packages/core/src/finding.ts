import { createHash } from "node:crypto";
import type { Severity, RemediationRisk } from "./rule-schema.js";

export const resultStates = [
  "PASS",
  "FAIL",
  "NOT_APPLICABLE",
  "NOT_CHECKED",
  "UNVERIFIED",
  "NEEDS_RUNTIME_TEST",
  "NEEDS_MANUAL_REVIEW",
  "NEEDS_AI_REVIEW",
  "ACCEPTED",
  "OPTIONAL",
  "BLOCKED",
  "ERROR"
] as const;
export type ResultState = (typeof resultStates)[number];
export type ConfidenceLevel = "confirmed" | "high" | "medium" | "low" | "unknown";

export interface FindingLocation {
  file: string;
  line?: number;
}

export interface Finding {
  fingerprint: string;
  ruleId: string;
  skillIds: string[];
  state: ResultState;
  severity: Severity;
  remediationRisk: RemediationRisk;
  confidence: ConfidenceLevel;
  location?: FindingLocation;
  expected: string;
  observed: string;
  evidence: string;
  applicability: string;
  recommendation: string;
  aiAssisted: boolean;
  impactClaim?: { category: string; consequence: string };
  alternativesChecked?: string;
  related?: Array<{ ruleId: string; location?: FindingLocation }>;
  gate?: { status: "deterministic" | "verified" | "unverified" | "disputed"; note?: string };
  exception?: { owner: string; justification: string; expires: string };
}

const redactions: Array<[RegExp, string]> = [
  [/AKIA[0-9A-Z]{16}/g, "[REDACTED:aws-key]"],
  [/\bsk_(live|test)_[A-Za-z0-9]{10,}/g, "[REDACTED:stripe-key]"],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/g, "[REDACTED:github-token]"],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[REDACTED:jwt]"],
  [/(bearer\s+)[A-Za-z0-9._~+/=-]{12,}/gi, "$1[REDACTED:token]"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[REDACTED:private-key]"],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED:email]"],
  [/((?:password|passwd|secret|api[_-]?key|token)\s*[:=]\s*)(["']?)[^\s"',;]{4,}\2/gi, "$1[REDACTED:secret]"]
];

export function redact(text: string): string {
  return redactions.reduce((acc, [pattern, replacement]) => acc.replace(pattern, replacement), text);
}

export function fingerprintOf(ruleId: string, location: FindingLocation | undefined, observed: string): string {
  return createHash("sha256")
    .update([ruleId, location?.file ?? "", observed.replace(/\s+/g, " ").trim()].join("\u0000"))
    .digest("hex")
    .slice(0, 16);
}

export function assignStableFingerprints(findings: readonly Finding[]): Finding[] {
  const seen = new Map<string, number>();
  return [...findings]
    .sort((a, b) => (a.location?.file ?? "").localeCompare(b.location?.file ?? "") || (a.location?.line ?? 0) - (b.location?.line ?? 0))
    .map((f) => {
      const n = seen.get(f.fingerprint) ?? 0;
      seen.set(f.fingerprint, n + 1);
      return n === 0 ? f : { ...f, fingerprint: `${f.fingerprint}.${n + 1}` };
    });
}

export function dedupeFindings(findings: readonly Finding[]): Finding[] {
  const byKey = new Map<string, Finding>();
  for (const finding of findings) {
    const key = `${finding.fingerprint}|${finding.location?.line ?? ""}`;
    if (!byKey.has(key)) byKey.set(key, finding);
  }
  return [...byKey.values()];
}
