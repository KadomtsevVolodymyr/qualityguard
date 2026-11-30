import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import type { Rule } from "./rule-schema.js";
import type { StaticValidator } from "./validators/types.js";

export const parsingKinds = ["ast", "structured", "pattern", "none"] as const;
export type ParsingKind = (typeof parsingKinds)[number];

export const adapterExecutableSchema = z
  .object({
    validators: z.number().int().min(0),
    ruleIds: z.array(z.string()),
    parsing: z.enum(parsingKinds),
    documentationOnly: z.boolean()
  })
  .strict();

export type AdapterExecutable = z.infer<typeof adapterExecutableSchema>;

export const adapterSchema = z
  .object({
    name: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string().min(2),
    kind: z.enum(["framework", "platform", "language", "database", "service", "infrastructure", "protocol"]),
    status: z.enum(["detection-only", "guidance"]),
    detects: z.object({ files: z.array(z.string()).default([]), dependencies: z.array(z.string()).default([]), content: z.array(z.string()).default([]) }),
    capabilities: z.object({ detection: z.boolean(), aiGuidance: z.boolean(), staticValidators: z.array(z.string()).default([]), runtime: z.boolean() }),
    limitations: z.array(z.string().min(5)).min(1),
    versionNotes: z.array(z.string()).default([]),
    guidance: z.string().min(3),
    executable: adapterExecutableSchema.optional()
  })
  .strict();

export type Adapter = z.infer<typeof adapterSchema>;

type Stack =
  | "js-backend"
  | "js-web"
  | "jsx"
  | "vue"
  | "svelte"
  | "py"
  | "dart"
  | "android"
  | "ios"
  | "rn"
  | "docker"
  | "k8s"
  | "gha"
  | "terraform"
  | "sql-code"
  | "express";

const adapterStacks: Readonly<Record<string, readonly Stack[]>> = {
  android: ["android"],
  ios: ["ios"],
  flutter: ["dart", "android", "ios"],
  "react-native": ["rn"],
  react: ["jsx", "js-web"],
  nextjs: ["jsx", "js-web", "js-backend"],
  vue: ["js-web", "vue"],
  svelte: ["js-web", "svelte"],
  angular: ["js-web"],
  "vanilla-web": ["js-web"],
  nodejs: ["js-backend", "express"],
  nestjs: ["js-backend"],
  "rest-api": ["js-backend", "py"],
  python: ["py"],
  django: ["py"],
  fastapi: ["py"],
  flask: ["py"],
  postgresql: ["sql-code"],
  mysql: ["sql-code"],
  sqlite: ["sql-code"],
  docker: ["docker"],
  kubernetes: ["k8s"],
  "github-actions": ["gha"]
};

const validatorStacks: Readonly<Record<string, readonly Stack[]>> = {
  "UX-INP-001": ["dart"],
  "UX-INP-003": ["dart"],
  "PRV-LOG-001": ["dart"],
  "SEC-TLS-001": ["dart"],
  "SUP-DEP-003": ["dart"],
  "MEM-LCY-001": ["dart"],
  "MEM-LCY-002": ["dart"],
  "MEM-LCY-003": ["dart"],
  "MEM-LCY-005": ["dart"],
  "STO-LOC-001": ["dart", "rn"],
  "MOB-REL-001": ["android"],
  "MOB-REL-002": ["android", "ios"],
  "MOB-REL-003": ["android"],
  "MOB-REL-004": ["android"],
  "MOB-REL-005": ["android"],
  "MOB-REL-007": ["android"],
  "MOB-REL-009": ["android"],
  "MOB-PLT-005": ["ios", "dart"],
  "MOB-REL-010": ["ios"],
  "SEC-INJ-001": ["js-backend", "py", "sql-code"],
  "SES-LIF-007": ["js-backend", "py"],
  "AUT-PWD-001": ["js-backend", "py"],
  "SEC-INJ-006": ["js-backend", "py"],
  "SEC-WEB-005": ["js-backend", "py"],
  "SES-LIF-001": ["js-backend"],
  "SEC-WEB-007": ["express"],
  "SEC-WEB-001": ["js-web", "vue", "svelte"],
  "SEC-WEB-002": ["jsx"],
  "PRD-DBG-001": ["js-backend", "py", "docker"],
  "INF-DOC-001": ["docker"],
  "INF-DOC-002": ["docker"],
  "INF-DOC-005": ["docker"],
  "INF-KUB-003": ["k8s"],
  "INF-IAC-003": ["terraform"],
  "CI-GHA-001": ["gha"],
  "CI-GHA-002": ["gha"],
  "CI-GHA-003": ["gha"],
  "CI-GHA-005": ["gha"],
  "BE-TMO-001": ["js-backend"],
  "BE-ERR-003": ["js-backend"],
  "SES-LIF-004": ["js-backend"],
  "SEC-API-001": ["express"],
  "SEC-API-004": ["js-backend"],
  "AUT-MFA-003": ["js-backend"],
  "OBS-LOG-002": ["js-backend"],
  "MEM-LCY-004": ["jsx"],
  "SEC-STO-006": ["js-web"],
  "ACC-SRD-007": ["jsx"],
  "ACC-SRD-003": ["jsx"]
};

const structuredRuleIds: ReadonlySet<string> = new Set(["MOB-REL-001", "MOB-REL-002", "MOB-REL-003", "MOB-REL-004", "MOB-PLT-005", "MOB-REL-010", "SUP-DEP-003"]);

const stackPlatforms: Readonly<Record<Stack, readonly string[]>> = {
  "js-backend": ["backend"],
  "js-web": ["web"],
  jsx: ["web"],
  vue: ["web"],
  svelte: ["web"],
  py: ["backend"],
  dart: ["ios", "android", "web"],
  android: ["android"],
  ios: ["ios"],
  rn: ["ios", "android"],
  docker: ["infrastructure"],
  k8s: ["infrastructure"],
  gha: ["ci"],
  terraform: ["infrastructure"],
  "sql-code": ["backend"],
  express: ["backend", "web"]
};

export type ValidatorDescriptor = Pick<StaticValidator, "ruleId" | "parsing">;

function applies(validator: ValidatorDescriptor, adapterName: string, rule: Pick<Rule, "platforms" | "technologies"> | undefined): boolean {
  const shared = (adapterStacks[adapterName] ?? []).filter((stack) => (validatorStacks[validator.ruleId] ?? []).includes(stack));
  if (shared.length === 0) return false;
  if (!rule) return true;
  const technologyOk = rule.technologies.includes("universal") || rule.technologies.includes(adapterName);
  const platformOk = rule.platforms.includes("universal") || shared.some((stack) => stackPlatforms[stack].some((platform) => rule.platforms.includes(platform)));
  return technologyOk && platformOk;
}

function parsingOf(validators: readonly ValidatorDescriptor[]): ParsingKind {
  if (validators.length === 0) return "none";
  const kinds = validators.map((v) => v.parsing ?? (structuredRuleIds.has(v.ruleId) ? "structured" : "pattern"));
  if (kinds.includes("ast")) return "ast";
  if (kinds.includes("structured")) return "structured";
  return "pattern";
}

export function summarizeExecutable(adapterName: string, validators: readonly ValidatorDescriptor[], rules?: readonly Pick<Rule, "id" | "platforms" | "technologies">[]): AdapterExecutable {
  const ruleById = new Map((rules ?? []).map((rule) => [rule.id, rule]));
  const matching = validators.filter((validator) => applies(validator, adapterName, ruleById.get(validator.ruleId)));
  const ruleIds = [...new Set(matching.map((validator) => validator.ruleId))].sort();
  return { validators: matching.length, ruleIds, parsing: parsingOf(matching), documentationOnly: matching.length === 0 };
}

export interface AdapterCapability {
  name: string;
  kind: Adapter["kind"];
  documentationOnly: boolean;
  executableValidators: number;
  parsing: ParsingKind;
  ruleIds: string[];
}

export function adapterCapabilityReport(adapters: readonly Adapter[], validators: readonly ValidatorDescriptor[], rules: readonly Pick<Rule, "id" | "platforms" | "technologies">[]): AdapterCapability[] {
  return adapters.map((adapter) => {
    const summary = summarizeExecutable(adapter.name, validators, rules);
    return {
      name: adapter.name,
      kind: adapter.kind,
      documentationOnly: summary.documentationOnly,
      executableValidators: summary.validators,
      parsing: summary.parsing,
      ruleIds: summary.ruleIds
    };
  });
}

export interface AdapterLoadResult {
  adapters: Adapter[];
  errors: string[];
}

export interface LoadAdaptersOptions {
  validators?: readonly ValidatorDescriptor[];
  rules?: readonly Pick<Rule, "id" | "platforms" | "technologies">[];
}

export async function loadAdapters(dir: string, registeredValidatorRuleIds: ReadonlySet<string>, options: LoadAdaptersOptions = {}): Promise<AdapterLoadResult> {
  const descriptors: readonly ValidatorDescriptor[] = options.validators ?? [...registeredValidatorRuleIds].map((ruleId) => ({ ruleId }));
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const adapters: Adapter[] = [];
  const errors: string[] = [];
  for (const entry of entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const base = join(dir, entry.name);
    const text = await readFile(join(base, "adapter.yaml"), "utf8").catch(() => undefined);
    if (text === undefined) {
      errors.push(`${entry.name}: missing adapter.yaml`);
      continue;
    }
    let raw: unknown;
    try {
      raw = parse(text);
    } catch (error) {
      errors.push(`${entry.name}: invalid YAML (${(error as Error).message})`);
      continue;
    }
    const parsed = adapterSchema.safeParse(raw);
    if (!parsed.success) {
      for (const i of parsed.error.issues) errors.push(`${entry.name}: ${i.path.join(".")}: ${i.message}`);
      continue;
    }
    const a = parsed.data;
    const executable = summarizeExecutable(a.name, descriptors, options.rules);
    if (a.name !== entry.name) errors.push(`${entry.name}: name must match directory`);
    if (!(await stat(join(base, a.guidance)).then(() => true, () => false))) errors.push(`${entry.name}: guidance file ${a.guidance} not found`);
    if (a.capabilities.aiGuidance !== true) errors.push(`${entry.name}: adapters without aiGuidance are not allowed`);
    for (const id of a.capabilities.staticValidators) {
      if (!registeredValidatorRuleIds.has(id)) errors.push(`${entry.name}: claims static validator for ${id} but none is registered`);
      else if (!executable.ruleIds.includes(id)) errors.push(`${entry.name}: claims static validator for ${id} but no registered validator applies to this adapter's technology`);
    }
    for (const id of executable.ruleIds) {
      if (!a.capabilities.staticValidators.includes(id)) errors.push(`${entry.name}: registered validator ${id} applies but is not listed in capabilities.staticValidators`);
    }
    adapters.push({ ...a, executable });
  }
  return { adapters, errors };
}
