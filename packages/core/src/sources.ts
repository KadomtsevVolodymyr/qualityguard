import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import type { Rule } from "./rule-schema.js";

export const sourceSchema = z
  .object({
    id: z.string().min(2),
    title: z.string().min(2),
    provider: z.string().min(2),
    url: z.string().url(),
    category: z.string().min(2),
    verifiedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    regions: z.array(z.string()).optional(),
    effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    notes: z.string().optional()
  })
  .strict();

export type Source = z.infer<typeof sourceSchema>;

export async function loadSources(dir: string): Promise<{ sources: Source[]; errors: string[] }> {
  const entries = await readdir(dir).catch(() => [] as string[]);
  const sources: Source[] = [];
  const errors: string[] = [];
  for (const name of entries.filter((n) => /\.ya?ml$/.test(n)).sort()) {
    const file = join(dir, name);
    let raw: unknown;
    try {
      raw = parse(await readFile(file, "utf8"));
    } catch (error) {
      errors.push(`${file}: invalid YAML (${(error as Error).message})`);
      continue;
    }
    if (!Array.isArray(raw)) {
      errors.push(`${file}: expected a YAML list of sources`);
      continue;
    }
    for (const item of raw) {
      const result = sourceSchema.safeParse(item);
      if (!result.success) {
        for (const issue of result.error.issues) errors.push(`${file}: ${issue.path.join(".") || "(root)"}: ${issue.message}`);
      } else sources.push(result.data);
    }
  }
  const seen = new Set<string>();
  for (const source of sources) {
    if (seen.has(source.id)) errors.push(`source ${source.id}: duplicate id`);
    seen.add(source.id);
  }
  return { sources, errors };
}

export const mandatoryProviders: ReadonlySet<string> = new Set(["apple", "google"]);

export function validateReferences(rules: readonly Rule[], sources: readonly Source[]): string[] {
  const ids = new Set(sources.map((s) => s.id));
  const byId = new Map(sources.map((s) => [s.id, s]));
  const errors: string[] = [];
  for (const rule of rules) {
    for (const ref of rule.references) {
      if (!ids.has(ref.sourceId)) errors.push(`${rule.id}: unknown source ${ref.sourceId}`);
    }
    if (rule.classification === "mandatory") {
      const binding = rule.references.some((ref) => {
        const source = byId.get(ref.sourceId);
        return source !== undefined && mandatoryProviders.has(source.provider);
      });
      if (!binding) errors.push(`${rule.id}: mandatory classification requires a binding policy source (${[...mandatoryProviders].join(", ")}); use conditional for standards guidance`);
    }
  }
  return errors;
}

export type PolicyFreshness = "fresh" | "stale" | "unverified";

export function sourceFreshness(source: Source, today: Date, maxAgeDays: number): PolicyFreshness {
  if (!source.verifiedOn) return "unverified";
  const ageDays = (today.getTime() - new Date(`${source.verifiedOn}T00:00:00Z`).getTime()) / 86_400_000;
  return ageDays > maxAgeDays ? "stale" : "fresh";
}
