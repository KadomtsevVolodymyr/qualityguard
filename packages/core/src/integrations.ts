import { chmod, cp, lstat, mkdir, readFile, readdir, readlink, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

export const agents = ["claude-code", "codex", "cursor", "github-copilot", "generic"] as const;
export type AgentName = (typeof agents)[number];

interface AgentSpec {
  skillsDir: string;
  template?: string;
  instructionFile?: { path: string; mode: "block" | "owned" };
}

export const agentSpecs: Record<AgentName, AgentSpec> = {
  "claude-code": { skillsDir: ".claude/skills", template: "integrations/claude-code/CLAUDE-snippet.md", instructionFile: { path: "CLAUDE.md", mode: "block" } },
  codex: { skillsDir: ".agents/skills", template: "integrations/codex/AGENTS-snippet.md", instructionFile: { path: "AGENTS.md", mode: "block" } },
  cursor: { skillsDir: ".cursor/skills", template: "integrations/cursor/qualityguard.mdc", instructionFile: { path: ".cursor/rules/qualityguard.mdc", mode: "owned" } },
  "github-copilot": { skillsDir: ".github/skills", template: "integrations/github-copilot/qualityguard.instructions.md", instructionFile: { path: ".github/instructions/qualityguard.instructions.md", mode: "owned" } },
  generic: { skillsDir: ".qualityguard/skills" }
};

const beginMarker = (version: string) => `<!-- qualityguard:begin version=${version} -->`;
const endMarker = "<!-- qualityguard:end -->";
const blockPattern = /<!-- qualityguard:begin[^>]*-->[\s\S]*?<!-- qualityguard:end -->\n?/;
const ownedMarker = ".qualityguard-owned";
const shimMarker = "# qualityguard-shim";
const shimRel = join(".qualityguard", "qg");

export interface Manifest {
  agent: AgentName;
  version: string;
  skills: string[];
  mode: "link" | "copy";
  skillsDir: string;
  instruction?: { path: string; mode: "block" | "owned"; createdFile: boolean };
}

export interface IntegrationOptions {
  frameworkRoot: string;
  target: string;
  agent: AgentName;
  copy?: boolean;
  skillsDir?: string;
  dryRun?: boolean;
}

export interface IntegrationResult {
  actions: string[];
  manifestPath: string;
}

const manifestPathFor = (target: string, agent: AgentName) => join(target, ".qualityguard", "integrations", `${agent}.json`);

async function exists(path: string): Promise<boolean> {
  return lstat(path).then(() => true, () => false);
}

async function listSkillDirs(frameworkRoot: string): Promise<string[]> {
  const base = join(frameworkRoot, "skills");
  const out: string[] = [];
  for (const e of await readdir(base, { withFileTypes: true })) {
    if (e.isDirectory() && (await exists(join(base, e.name, "SKILL.md")))) out.push(e.name);
  }
  return out.sort();
}

async function removeOwnedSkill(dest: string, source: string): Promise<boolean> {
  const st = await lstat(dest).catch(() => undefined);
  if (!st) return false;
  if (st.isSymbolicLink() && resolve(dirname(dest), await readlink(dest)) === source) {
    await rm(dest);
    return true;
  }
  if (st.isDirectory() && (await exists(join(dest, ownedMarker)))) {
    await rm(dest, { recursive: true });
    return true;
  }
  return false;
}

async function isOwnedSkill(dest: string, source: string): Promise<boolean> {
  const st = await lstat(dest).catch(() => undefined);
  if (!st) return false;
  if (st.isSymbolicLink()) return resolve(dirname(dest), await readlink(dest)) === source;
  return st.isDirectory() && (await exists(join(dest, ownedMarker)));
}

function inside(root: string, candidate: string): boolean {
  const rel = relative(root, candidate);
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

function renderTemplate(text: string, skillsDirRef: string): string {
  return text.replaceAll("{{SKILLS_DIR}}", skillsDirRef);
}

async function readManifest(path: string): Promise<Manifest | undefined> {
  const text = await readFile(path, "utf8").catch(() => undefined);
  return text === undefined ? undefined : (JSON.parse(text) as Manifest);
}

export async function installIntegration(o: IntegrationOptions): Promise<IntegrationResult> {
  const target = resolve(o.target);
  const spec = agentSpecs[o.agent];
  const version = (await readFile(join(o.frameworkRoot, "VERSION"), "utf8")).trim();
  const skillsRel = o.skillsDir ?? spec.skillsDir;
  const skillsAbs = resolve(target, skillsRel);
  const names = await listSkillDirs(o.frameworkRoot);
  const actions: string[] = [];
  const manifestPath = manifestPathFor(target, o.agent);
  const previous = await readManifest(manifestPath);
  const mode = o.copy ? "copy" : "link";
  if (!o.dryRun) await mkdir(skillsAbs, { recursive: true });

  if (previous) {
    for (const name of previous.skills.filter((n) => !names.includes(n) && !n.includes("/") && !n.includes(".."))) {
      const dest = join(resolve(target, previous.skillsDir), name);
      if (!inside(target, resolve(target, previous.skillsDir))) continue;
      if (!o.dryRun) await removeOwnedSkill(dest, join(o.frameworkRoot, "skills", name));
      actions.push(`removed stale skill ${name}`);
    }
  }
  const installed: string[] = [];
  for (const name of names) {
    const source = resolve(o.frameworkRoot, "skills", name);
    const dest = join(skillsAbs, name);
    const was = await lstat(dest).catch(() => undefined);
    if (was) {
      const owned = o.dryRun ? await isOwnedSkill(dest, source) : await removeOwnedSkill(dest, source);
      if (!owned) {
        actions.push(`skipped ${name}: ${relative(target, dest)} exists and is not managed by QualityGuard`);
        continue;
      }
    }
    if (!o.dryRun) {
      if (mode === "copy") {
        await cp(source, dest, { recursive: true });
        await writeFile(join(dest, ownedMarker), version + "\n");
      } else await symlink(source, dest, "dir");
    }
    installed.push(name);
  }
  actions.push(`${previous ? "updated" : "installed"} ${installed.length} skills in ${relative(target, skillsAbs) || "."} (${mode})`);

  let instruction: Manifest["instruction"];
  if (spec.template && spec.instructionFile) {
    const template = await readFile(join(o.frameworkRoot, spec.template), "utf8");
    const skillsRef = relative(target, skillsAbs) || ".";
    const body = renderTemplate(template, skillsRef);
    const file = resolve(target, spec.instructionFile.path);
    const existing = await readFile(file, "utf8").catch(() => undefined);
    if (spec.instructionFile.mode === "owned") {
      if (existing !== undefined && !previous?.instruction) {
        actions.push(`skipped ${spec.instructionFile.path}: exists and is not managed by QualityGuard`);
      } else {
        if (!o.dryRun) {
          await mkdir(dirname(file), { recursive: true });
          await writeFile(file, body);
        }
        instruction = { path: spec.instructionFile.path, mode: "owned", createdFile: true };
        actions.push(`${existing === undefined ? "created" : "updated"} ${spec.instructionFile.path}`);
      }
    } else {
      const block = `${beginMarker(version)}\n${body.trimEnd()}\n${endMarker}\n`;
      let next: string;
      if (existing === undefined) next = block;
      else if (blockPattern.test(existing)) next = existing.replace(blockPattern, block);
      else next = `${existing.replace(/\n*$/, "\n")}\n${block}`;
      if (!o.dryRun) {
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, next);
      }
      instruction = { path: spec.instructionFile.path, mode: "block", createdFile: previous?.instruction?.createdFile ?? existing === undefined };
      actions.push(`${existing === undefined ? "created" : "updated"} instruction block in ${spec.instructionFile.path}`);
    }
  }
  const shimPath = resolve(target, shimRel);
  const shimBody = `#!/bin/sh\n${shimMarker}\nexec node ${JSON.stringify(join(resolve(o.frameworkRoot), "apps/cli/dist/src/main.js"))} "$@"\n`;
  const shimExisting = await readFile(shimPath, "utf8").catch(() => undefined);
  if (shimExisting !== undefined && !shimExisting.includes(shimMarker)) actions.push(`skipped ${shimRel}: exists and is not managed by QualityGuard`);
  else {
    if (!o.dryRun) {
      await mkdir(dirname(shimPath), { recursive: true });
      await writeFile(shimPath, shimBody, { mode: 0o755 });
      await chmod(shimPath, 0o755);
    }
    if (shimExisting !== shimBody) actions.push(`${shimExisting === undefined ? "created" : "updated"} ${shimRel}`);
  }
  const manifest: Manifest = { agent: o.agent, version, skills: installed, mode, skillsDir: skillsRel, ...(instruction ? { instruction } : {}) };
  if (!o.dryRun) {
    await mkdir(dirname(manifestPath), { recursive: true });
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  }
  return { actions, manifestPath };
}

export async function uninstallIntegration(o: { frameworkRoot: string; target: string; agent: AgentName; dryRun?: boolean }): Promise<IntegrationResult> {
  const target = resolve(o.target);
  const manifestPath = manifestPathFor(target, o.agent);
  const manifest = await readManifest(manifestPath);
  if (!manifest) return { actions: [`nothing to uninstall: no ${o.agent} integration recorded in ${target}`], manifestPath };
  const actions: string[] = [];
  const skillsRoot = resolve(target, manifest.skillsDir);
  if (!inside(target, skillsRoot) || (manifest.instruction && !inside(target, resolve(target, manifest.instruction.path)))) {
    return { actions: [`refused: ${manifestPath} points outside ${target}`], manifestPath };
  }
  let removed = 0;
  for (const name of manifest.skills.filter((n) => !n.includes("/") && !n.includes(".."))) {
    const dest = join(skillsRoot, name);
    if (o.dryRun ? await exists(dest) : await removeOwnedSkill(dest, join(o.frameworkRoot, "skills", name))) removed += 1;
  }
  actions.push(`removed ${removed} skills`);
  if (manifest.instruction) {
    const file = resolve(target, manifest.instruction.path);
    const text = await readFile(file, "utf8").catch(() => undefined);
    if (text !== undefined) {
      if (manifest.instruction.mode === "owned") {
        if (!o.dryRun) await rm(file);
        actions.push(`removed ${manifest.instruction.path}`);
      } else {
        const stripped = text.replace(blockPattern, "").replace(/\n{3,}/g, "\n\n");
        if (!o.dryRun) {
          if (stripped.trim() === "" && manifest.instruction.createdFile) await rm(file);
          else await writeFile(file, stripped.replace(/\n+$/, "\n"));
        }
        actions.push(`removed instruction block from ${manifest.instruction.path}`);
      }
    }
  }
  if (!o.dryRun) {
    await rm(manifestPath);
    if ((await readdir(dirname(manifestPath)).catch(() => ["x"])).length === 0) {
      const shimPath = resolve(target, shimRel);
      const shimText = await readFile(shimPath, "utf8").catch(() => undefined);
      if (shimText?.includes(shimMarker)) await rm(shimPath);
    }
    for (const dir of [dirname(manifestPath), dirname(dirname(manifestPath))]) {
      if ((await readdir(dir).catch(() => ["x"])).length === 0) await rm(dir, { recursive: true });
    }
  }
  return { actions, manifestPath };
}

export async function integrationStatus(frameworkRoot: string, target: string): Promise<Array<{ agent: AgentName; version: string; current: boolean; skills: number }>> {
  const frameworkVersion = (await readFile(join(frameworkRoot, "VERSION"), "utf8")).trim();
  const out: Array<{ agent: AgentName; version: string; current: boolean; skills: number }> = [];
  for (const agent of agents) {
    const m = await readManifest(manifestPathFor(resolve(target), agent));
    if (m) out.push({ agent, version: m.version, current: m.version === frameworkVersion, skills: m.skills.length });
  }
  return out;
}
