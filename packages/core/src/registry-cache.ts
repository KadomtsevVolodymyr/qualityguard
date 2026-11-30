import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { loadRules } from "./rule-loader.js";
import { loadSkills, type SkillInfo } from "./skill-validator.js";
import { loadSources, type Source } from "./sources.js";
import type { Rule } from "./rule-schema.js";

export interface Registry {
  rules: Rule[];
  sources: Source[];
  skills: SkillInfo[];
  errors: string[];
}

async function walk(dir: string, out: string[]): Promise<void> {
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "references") await walk(p, out);
    } else if (/\.ya?ml$|SKILL\.md$/.test(e.name)) out.push(p);
  }
}

export async function registrySignature(frameworkRoot: string): Promise<string> {
  const files: string[] = [];
  for (const d of ["rules", "registries/sources", "skills"]) await walk(join(frameworkRoot, d), files);
  files.sort();
  const hash = createHash("sha256");
  for (const f of files) {
    const s = await stat(f).catch(() => undefined);
    hash.update(`${f}:${s?.size ?? 0}:${Math.trunc(s?.mtimeMs ?? 0)}\n`);
  }
  return hash.digest("hex");
}

export async function loadRegistry(frameworkRoot: string, cacheFile?: string): Promise<Registry & { fromCache: boolean }> {
  const signature = cacheFile ? await registrySignature(frameworkRoot) : "";
  if (cacheFile) {
    try {
      const cached = JSON.parse(await readFile(cacheFile, "utf8")) as { signature: string; registry: Registry };
      if (cached.signature === signature) return { ...cached.registry, fromCache: true };
    } catch {
      void 0;
    }
  }
  const { rules, errors: ruleErrors } = await loadRules(join(frameworkRoot, "rules"));
  const { sources, errors: sourceErrors } = await loadSources(join(frameworkRoot, "registries/sources"));
  const { skills } = await loadSkills(join(frameworkRoot, "skills"), rules);
  const registry: Registry = { rules, sources, skills, errors: [...ruleErrors, ...sourceErrors] };
  if (cacheFile && registry.errors.length === 0) {
    await mkdir(dirname(cacheFile), { recursive: true });
    await writeFile(cacheFile, JSON.stringify({ signature, registry })).catch(() => undefined);
  }
  return { ...registry, fromCache: false };
}
