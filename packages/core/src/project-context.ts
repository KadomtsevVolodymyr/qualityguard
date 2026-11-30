import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { z } from "zod";
import type { Finding } from "./finding.js";
import type { ProjectManifest } from "./discovery.js";

export const auditDepths = ["quick", "standard", "deep", "release", "incremental"] as const;
export type AuditDepth = (typeof auditDepths)[number];

export const contextSchema = z
  .object({
    version: z.literal(1),
    project: z.object({ name: z.string().optional(), type: z.string().optional(), distribution: z.array(z.string()).default([]) }).default({}),
    features: z.array(z.object({ name: z.string(), status: z.enum(["present", "absent", "unknown"]), evidence: z.array(z.string()).default([]) })).default([]),
    criticalJourneys: z.array(z.object({ name: z.string(), steps: z.array(z.string()).default([]) })).default([]),
    constraints: z.array(z.string()).default([]),
    intentionalDecisions: z
      .array(
        z.object({
          ruleId: z.string(),
          scope: z.string().default("*"),
          decision: z.string().min(5),
          rationale: z.string().min(10),
          owner: z.string().optional(),
          evidenceFile: z.string().optional(),
          evidenceSha: z.string().optional(),
          approvalEvidence: z.string().optional()
        })
      )
      .default([]),
    auditPreferences: z.object({ depth: z.enum(auditDepths).default("standard"), showOptional: z.boolean().default(false) }).default({}),
    unknown: z.array(z.string()).default([])
  })
  .strict();

export type ProjectContext = z.infer<typeof contextSchema>;

export const emptyContext = (): ProjectContext => contextSchema.parse({ version: 1 });

export async function loadContext(path: string): Promise<ProjectContext> {
  const text = await readFile(path, "utf8").catch(() => undefined);
  if (text === undefined) return emptyContext();
  const parsed = contextSchema.safeParse(parse(text));
  if (!parsed.success) throw new Error(`Invalid project context ${path}: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  return parsed.data;
}

export function draftContext(manifest: ProjectManifest, name: string): string {
  const draft: ProjectContext = {
    version: 1,
    project: { name, type: manifest.detections.some((d) => ["flutter", "react-native", "ios", "android"].includes(d.technology)) ? "mobile" : "unknown", distribution: [] },
    features: manifest.capabilities.map((c) => ({ name: c.name, status: "present" as const, evidence: c.evidence.slice(0, 3) })),
    criticalJourneys: [],
    constraints: [],
    intentionalDecisions: [],
    auditPreferences: { depth: "standard", showOptional: false },
    unknown: ["critical user journeys", "target audience and age range", "distribution regions", "which detected features are actually shipped (detection is heuristic)", "product constraints that justify non-default implementations"]
  };
  return stringify(draft, { lineWidth: 0 });
}

export function applyIntentionalDecisions(findings: readonly Finding[], context: ProjectContext, root: string, mandatory: ReadonlySet<string>): Promise<{ findings: Finding[]; applied: string[]; rejected: string[] }> {
  return (async () => {
    const applied: string[] = [];
    const rejected: string[] = [];
    const out: Finding[] = [];
    for (const f of findings) {
      const d = context.intentionalDecisions.find((x) => x.ruleId === f.ruleId && (x.scope === "*" || x.scope === f.location?.file));
      if (!d || f.state !== "FAIL") {
        out.push(f);
        continue;
      }
      if ((mandatory.has(f.ruleId) || f.severity === "critical") && !d.approvalEvidence) {
        rejected.push(`${f.ruleId}: mandatory or critical finding cannot be accepted by an intentional decision without approvalEvidence`);
        out.push(f);
        continue;
      }
      if (d.evidenceFile && d.evidenceSha) {
        const sha = createHash("sha256").update(await readFile(join(root, d.evidenceFile)).catch(() => Buffer.from(""))).digest("hex").slice(0, 16);
        if (sha !== d.evidenceSha) {
          rejected.push(`${f.ruleId}: decision reopened because ${d.evidenceFile} changed since the decision was recorded`);
          out.push(f);
          continue;
        }
      }
      applied.push(f.fingerprint);
      out.push({ ...f, state: "ACCEPTED", observed: `${f.observed} [intentional decision: ${d.decision}]` });
    }
    return { findings: out, applied, rejected };
  })();
}

export function depthRuleFilter(depth: AuditDepth, severity: string, classification: string, prefix: string): boolean {
  if (depth === "quick") return severity === "critical" || severity === "high" || classification === "mandatory";
  if (depth === "release") return true;
  void prefix;
  return true;
}
