import { z } from "zod";

export const severities = ["critical", "high", "medium", "low", "informational"] as const;
export const remediationRisks = ["trivial", "low", "moderate", "high", "critical"] as const;
export const classifications = ["mandatory", "conditional", "recommendation", "optional"] as const;
export const verificationMethods = ["static", "runtime", "manual", "ai-assisted"] as const;
export const implementationStatuses = ["specified", "manual-only", "ai-instructed", "ai-evaluated", "static-validator", "runtime-validator"] as const;
export const auditModes = ["ai-assisted", "deterministic", "runtime", "manual"] as const;

const semver = /^\d+\.\d+\.\d+$/;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export const ruleSchema = z
  .object({
    id: z.string().regex(/^[A-Z]{2,6}-[A-Z]{2,6}-\d{3}$/),
    version: z.string().regex(semver),
    title: z.string().min(5),
    category: z.string().min(2),
    subcategory: z.string().min(2),
    status: z.enum(["draft", "active", "deprecated", "superseded"]),
    classification: z.enum(classifications),
    severity: z.enum(severities),
    fixRisk: z.enum(remediationRisks),
    autofix: z.enum(["none", "conditional", "safe"]),
    owner: z.string().min(2),
    platforms: z.array(z.string().min(2)).min(1),
    technologies: z.array(z.string().min(2)).min(1),
    verificationMethods: z.array(z.enum(verificationMethods)).min(1),
    implementationStatus: z.enum(implementationStatuses),
    applicability: z.record(z.union([z.boolean(), z.string(), z.array(z.string())])).default({}),
    requires: z.array(z.string()).default([]),
    agentConditions: z.array(z.string().min(5)).default([]),
    audit: z
      .object({
        mode: z.enum(auditModes),
        discover: z.array(z.string().min(3)).min(1),
        procedure: z.array(z.string().min(10)).min(2),
        validEquivalents: z.array(z.string().min(5)).default([]),
        failSignals: z.array(z.string().min(5)).min(1),
        passSignals: z.array(z.string().min(5)).min(1),
        runtimeCheck: z.string().min(10).optional(),
        manualEvidence: z.string().min(10).optional()
      })
      .strict()
      .optional(),
    intent: z.string().min(10),
    checks: z.array(z.string().min(5)).min(1),
    acceptanceCriteria: z.array(z.string().min(5)).min(1),
    exceptions: z.array(z.string().min(3)).default([]),
    falsePositiveIndicators: z.array(z.string().min(3)).default([]),
    evidence: z.object({ required: z.array(z.string().min(2)).min(1) }),
    remediation: z.object({
      preserveBusinessLogic: z.boolean(),
      preserveDesignSystem: z.boolean(),
      allowNewDependencies: z.boolean(),
      requiresApproval: z.boolean(),
      template: z.string().optional()
    }),
    references: z.array(z.object({ sourceId: z.string().min(2), section: z.string().optional(), verifiedOn: z.string().regex(isoDate).optional() })).default([]),
    dependsOn: z.array(z.string()).default([]),
    conflictsWith: z.array(z.string()).default([]),
    supersedes: z.array(z.string()).default([]),
    regions: z.array(z.string()).default([]),
    effectiveFrom: z.string().regex(isoDate).optional(),
    expiresOn: z.string().regex(isoDate).optional(),
    fixtures: z.array(z.string()).default([]),
    complianceMapping: z.array(z.string()).default([])
  })
  .strict();

export type Rule = z.infer<typeof ruleSchema>;
export type Severity = (typeof severities)[number];
export type RemediationRisk = (typeof remediationRisks)[number];
