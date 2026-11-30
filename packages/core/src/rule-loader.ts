import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { ruleSchema, type Rule } from "./rule-schema.js";
import { capabilityNames } from "./capabilities.js";

export interface RuleLoadResult {
  rules: Rule[];
  errors: string[];
}

async function listYamlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return listYamlFiles(path);
      return /\.ya?ml$/.test(entry.name) ? [path] : [];
    })
  );
  return nested.flat().sort();
}

export async function loadRules(rulesDir: string): Promise<RuleLoadResult> {
  const files = await listYamlFiles(rulesDir);
  const rules: Rule[] = [];
  const errors: string[] = [];
  for (const file of files) {
    let raw: unknown;
    try {
      raw = parse(await readFile(file, "utf8"));
    } catch (error) {
      errors.push(`${file}: invalid YAML (${(error as Error).message})`);
      continue;
    }
    const result = ruleSchema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) errors.push(`${file}: ${issue.path.join(".") || "(root)"}: ${issue.message}`);
      continue;
    }
    rules.push(result.data);
  }
  errors.push(...validateRegistry(rules));
  return { rules, errors };
}

export function validateRegistry(rules: readonly Rule[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const rule of rules) {
    if (ids.has(rule.id)) errors.push(`${rule.id}: duplicate rule id`);
    ids.add(rule.id);
  }
  for (const rule of rules) {
    for (const ref of [...rule.dependsOn, ...rule.conflictsWith, ...rule.supersedes]) {
      if (!ids.has(ref)) errors.push(`${rule.id}: references unknown rule ${ref}`);
    }
    if (rule.classification === "mandatory" && rule.references.length === 0) {
      errors.push(`${rule.id}: mandatory rules must cite at least one source reference`);
    }
    if (rule.autofix !== "none" && rule.remediation.preserveBusinessLogic !== true) {
      errors.push(`${rule.id}: autofix requires preserveBusinessLogic`);
    }
    if (rule.autofix !== "none" && (rule.fixRisk === "high" || rule.fixRisk === "critical") && !rule.remediation.requiresApproval) {
      errors.push(`${rule.id}: high-risk autofix must require approval`);
    }
    for (const cap of rule.requires) if (!capabilityNames.has(cap)) errors.push(`${rule.id}: unknown capability ${cap} in requires`);
    const aiStatus = rule.implementationStatus === "ai-instructed" || rule.implementationStatus === "ai-evaluated";
    if ((aiStatus || rule.implementationStatus === "manual-only") && !rule.audit) errors.push(`${rule.id}: status ${rule.implementationStatus} requires an audit block`);
    if (rule.implementationStatus === "manual-only" && !rule.audit?.manualEvidence) errors.push(`${rule.id}: manual-only rules need audit.manualEvidence`);
    if (rule.audit?.mode === "runtime" && !rule.audit.runtimeCheck) errors.push(`${rule.id}: runtime mode needs audit.runtimeCheck`);
    if (rule.implementationStatus === "static-validator" && !rule.verificationMethods.includes("static")) {
      errors.push(`${rule.id}: static-validator status requires the static verification method`);
    }
  }
  return errors;
}
