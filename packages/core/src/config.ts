import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { z } from "zod";
import type { Rule } from "./rule-schema.js";
import { severities } from "./rule-schema.js";
import type { ScanLimits, ScanSettings } from "./scan.js";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const exceptionSchema = z
  .object({
    ruleId: z.string(),
    scope: z.string().min(1).default("*"),
    justification: z.string().min(10),
    owner: z.string().min(2),
    created: date,
    expires: date,
    riskAcceptance: z.string().min(5),
    approvalEvidence: z.string().min(5).optional()
  })
  .strict();

export const selectionSchema = z
  .object({
    prefixes: z.array(z.string()).default([]),
    ruleIds: z.array(z.string()).default([]),
    platforms: z.array(z.string()).default([]),
    technologies: z.array(z.string()).default([])
  })
  .strict();

export const configSchema = z
  .object({
    version: z.literal(1),
    audit: z
      .object({
        profiles: z.array(z.string()).default([]),
        excludeRules: z.array(z.string()).default([]),
        excludePaths: z.array(z.string()).default([]),
        includePaths: z.array(z.string()).default([]),
        useGitignore: z.boolean().default(true),
        limits: z
          .object({
            maxFileBytes: z.number().int().positive().optional(),
            maxCacheBytes: z.number().int().positive().optional(),
            maxTotalReadBytes: z.number().int().positive().optional(),
            maxDepth: z.number().int().positive().optional(),
            concurrency: z.number().int().positive().optional()
          })
          .strict()
          .default({}),
        minimumSeverity: z.enum(severities).default("informational"),
        modelRouting: z.object({ light: z.string().optional(), capable: z.string().optional(), verify: z.string().optional() }).default({}),
        maxAiRequests: z.number().int().positive().optional()
      })
      .default({}),
    profiles: z.record(selectionSchema).default({}),
    exceptions: z.array(exceptionSchema).default([]),
    reporting: z.object({ outputDirectory: z.string().default(".qualityguard/reports") }).default({}),
    compliance: z.object({ requireFreshPolicies: z.boolean().default(true), maxPolicyAgeDays: z.number().int().positive().default(90) }).default({})
  })
  .strict();

export type QualityGuardConfig = z.infer<typeof configSchema>;
export type Exception = z.infer<typeof exceptionSchema>;
export type Selection = z.infer<typeof selectionSchema>;

export const builtinProfiles: Record<string, Selection> = {
  security: { prefixes: ["SEC", "ATZ", "AUT", "SES", "SUP", "PRV"], ruleIds: [], platforms: [], technologies: [] },
  privacy: { prefixes: ["PRV"], ruleIds: [], platforms: [], technologies: [] },
  ux: { prefixes: ["UX", "UI", "ACC", "NAV", "FLW", "LCY", "FRM"], ruleIds: [], platforms: [], technologies: [] },
  tests: { prefixes: ["TQA", "TST"], ruleIds: [], platforms: [], technologies: [] },
  accessibility: { prefixes: ["ACC"], ruleIds: [], platforms: [], technologies: [] },
  reliability: { prefixes: ["NET", "DAT", "STO", "MEM", "PRF"], ruleIds: [], platforms: [], technologies: [] },
  backend: { prefixes: ["BE", "API", "DB", "INF", "CI", "OBS", "TST"], ruleIds: [], platforms: [], technologies: [] },
  production: { prefixes: ["PRD", "REL", "OBS", "CI"], ruleIds: [], platforms: [], technologies: [] },
  payments: { prefixes: ["PAY", "SUB"], ruleIds: [], platforms: [], technologies: [] },
  "store-apple": { prefixes: ["APL"], ruleIds: [], platforms: [], technologies: [] },
  "store-google": { prefixes: ["GPL"], ruleIds: [], platforms: [], technologies: [] },
  "store-all": { prefixes: ["APL", "GPL"], ruleIds: [], platforms: [], technologies: [] },
  mobile: { prefixes: ["MOB", "NTF", "DLK", "LCY", "APL", "GPL"], ruleIds: [], platforms: [], technologies: [] },
  web: { prefixes: ["WEB", "ACC", "UI"], ruleIds: [], platforms: [], technologies: [] }
};

export function scanSettingsOf(config: Pick<QualityGuardConfig, "audit" | "reporting"> | undefined): ScanSettings {
  if (!config) return {};
  const limits: Partial<ScanLimits> = {};
  for (const [key, value] of Object.entries(config.audit.limits)) if (value !== undefined) (limits as Record<string, number>)[key] = value;
  return { excludePaths: config.audit.excludePaths, includePaths: config.audit.includePaths, useGitignore: config.audit.useGitignore, reportsDirectory: config.reporting.outputDirectory, limits };
}

export const defaultConfig = (): QualityGuardConfig => configSchema.parse({ version: 1 });

export async function loadConfig(path: string): Promise<QualityGuardConfig> {
  const parsed = configSchema.safeParse(parse(await readFile(path, "utf8")));
  if (!parsed.success) throw new Error(`Invalid config ${path}: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  return parsed.data;
}

export function validateConfig(config: QualityGuardConfig, rules: readonly Rule[], today: Date): string[] {
  const errors: string[] = [];
  const byId = new Map(rules.map((r) => [r.id, r]));
  for (const name of config.audit.profiles) {
    if (!builtinProfiles[name] && !config.profiles[name]) errors.push(`unknown profile ${name}`);
  }
  for (const ex of config.exceptions) {
    const rule = byId.get(ex.ruleId);
    if (!rule) {
      errors.push(`exception for unknown rule ${ex.ruleId}`);
      continue;
    }
    if (rule.classification === "mandatory" && !ex.approvalEvidence) {
      errors.push(`exception for mandatory rule ${ex.ruleId} requires approvalEvidence`);
    }
    if (new Date(`${ex.expires}T00:00:00Z`) < new Date(`${ex.created}T00:00:00Z`)) errors.push(`exception for ${ex.ruleId}: expires before created`);
    if (new Date(`${ex.expires}T00:00:00Z`) < today) errors.push(`exception for ${ex.ruleId} expired on ${ex.expires}`);
  }
  return errors;
}

export function selectRules(rules: readonly Rule[], config: QualityGuardConfig, profileNames: readonly string[]): Rule[] {
  const names = profileNames.length > 0 ? profileNames : config.audit.profiles;
  const excluded = new Set(config.audit.excludeRules);
  const selections = names.map((n) => config.profiles[n] ?? builtinProfiles[n]).filter((s): s is Selection => s !== undefined);
  const minIdx = severities.indexOf(config.audit.minimumSeverity);
  return rules.filter((r) => {
    if (excluded.has(r.id)) return false;
    if (severities.indexOf(r.severity) > minIdx) return false;
    if (selections.length === 0) return true;
    return selections.some(
      (s) =>
        s.ruleIds.includes(r.id) ||
        (s.prefixes.length > 0 && s.prefixes.includes(r.id.split("-")[0] ?? "")) ||
        (s.platforms.length > 0 && r.platforms.some((p) => s.platforms.includes(p))) ||
        (s.technologies.length > 0 && r.technologies.some((t) => s.technologies.includes(t)))
    );
  });
}

export function activeExceptionFor(config: QualityGuardConfig, ruleId: string, file: string | undefined, today: Date): Exception | undefined {
  return config.exceptions.find((ex) => {
    if (ex.ruleId !== ruleId) return false;
    if (new Date(`${ex.expires}T23:59:59Z`) < today) return false;
    const rule = ex.scope === "*" || (file !== undefined && (file === ex.scope || (ex.scope.endsWith("/*") && file.startsWith(ex.scope.slice(0, -1)))));
    return rule;
  });
}
