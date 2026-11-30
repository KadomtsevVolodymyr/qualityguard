import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import type { Rule } from "./rule-schema.js";

export interface SkillInfo {
  name: string;
  description: string;
  path: string;
  rules: string[];
}

export interface SkillLoadResult {
  skills: SkillInfo[];
  errors: string[];
}

const namePattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const requiredSections = [
  "Purpose",
  "Scope",
  "Applicability",
  "Audit workflow",
  "Evidence requirements",
  "False positives",
  "Remediation constraints",
  "Acceptance criteria",
  "Output format"
];

export function splitFrontmatter(text: string): { data: Record<string, unknown>; body: string } | undefined {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return undefined;
  const data = parse(match[1] ?? "");
  if (typeof data !== "object" || data === null || Array.isArray(data)) return undefined;
  return { data: data as Record<string, unknown>, body: match[2] ?? "" };
}

export async function loadSkills(skillsDir: string, rules: readonly Rule[]): Promise<SkillLoadResult> {
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const entries = await readdir(skillsDir, { withFileTypes: true }).catch(() => []);
  const skills: SkillInfo[] = [];
  const errors: string[] = [];
  for (const entry of entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const dir = join(skillsDir, entry.name);
    const file = join(dir, "SKILL.md");
    const exists = await stat(file).then(() => true, () => false);
    if (!exists) {
      errors.push(`${entry.name}: missing SKILL.md`);
      continue;
    }
    const text = await readFile(file, "utf8");
    const parsed = splitFrontmatter(text);
    if (!parsed) {
      errors.push(`${entry.name}: SKILL.md has no valid YAML frontmatter`);
      continue;
    }
    const { data, body } = parsed;
    const name = data["name"];
    const description = data["description"];
    if (typeof name !== "string" || name.length < 1 || name.length > 64 || !namePattern.test(name)) {
      errors.push(`${entry.name}: invalid name (1-64 chars, lowercase alphanumerics and single hyphens)`);
    } else if (name !== entry.name) {
      errors.push(`${entry.name}: name "${name}" must match the directory name`);
    }
    if (typeof description !== "string" || description.length < 1 || description.length > 1024) {
      errors.push(`${entry.name}: description must be 1-1024 characters`);
    }
    const compatibility = data["compatibility"];
    if (compatibility !== undefined && (typeof compatibility !== "string" || compatibility.length < 1 || compatibility.length > 500)) {
      errors.push(`${entry.name}: compatibility must be 1-500 characters`);
    }
    const metadata = data["metadata"];
    if (metadata !== undefined) {
      const ok = typeof metadata === "object" && metadata !== null && Object.values(metadata).every((v) => typeof v === "string");
      if (!ok) errors.push(`${entry.name}: metadata must map string keys to string values`);
    }
    if (text.split("\n").length > 500) errors.push(`${entry.name}: SKILL.md exceeds 500 lines`);
    for (const section of requiredSections) {
      if (!new RegExp(`^#{1,3}\\s+${section}\\b`, "mi").test(body)) errors.push(`${entry.name}: missing required section "${section}"`);
    }
    const declared = typeof metadata === "object" && metadata !== null ? String((metadata as Record<string, unknown>)["rules"] ?? "") : "";
    const referenced = declared.split(/[\s,]+/).filter(Boolean);
    for (const id of referenced) if (!ruleIds.has(id)) errors.push(`${entry.name}: references unknown rule ${id}`);
    const topicsText = await readFile(join(dir, "topics.yaml"), "utf8").catch(() => undefined);
    if (topicsText !== undefined) {
      const topics = ((parse(topicsText) as { topics?: Array<{ name: string; rules: string[] }> }).topics ?? []);
      const fromTopics = new Set(topics.flatMap((t) => t.rules));
      for (const id of fromTopics) if (!referenced.includes(id)) errors.push(`${entry.name}: topic rule ${id} missing from metadata.rules`);
      for (const id of referenced) if (!fromTopics.has(id)) errors.push(`${entry.name}: rule ${id} is in no topic`);
    }
    skills.push({ name: entry.name, description: typeof description === "string" ? description : "", path: dir, rules: referenced });
  }
  return { skills, errors };
}
