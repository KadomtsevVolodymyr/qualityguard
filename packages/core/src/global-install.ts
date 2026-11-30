import { lstat, mkdir, readFile, readdir, readlink, rm, symlink, writeFile, chmod } from "node:fs/promises";
import { delimiter, dirname, join, resolve } from "node:path";

export const globalSkillName = "quality-audit";
const shimMarker = "# qualityguard-global-shim";

export interface GlobalOptions {
  frameworkRoot: string;
  home: string;
  env?: NodeJS.ProcessEnv;
  dryRun?: boolean;
}

export interface GlobalManifest {
  version: string;
  frameworkRoot: string;
  links: string[];
  shim?: string;
}

export interface GlobalResult {
  actions: string[];
  problems: string[];
}

export interface GlobalStatus {
  installed: boolean;
  current: boolean;
  frameworkRoot?: string;
  version?: string;
  frameworkVersion: string;
  cliBuilt: boolean;
  binOnPath: boolean;
  links: Array<{ path: string; valid: boolean }>;
  shim?: { path: string; present: boolean };
  problems: string[];
}

/// Directories that receive the orchestration skill: Claude Code user skills, Codex user skills and the global command directory.
export async function globalTargets(o: GlobalOptions): Promise<{ skillDirs: string[]; binDir: string }> {
  const env = o.env ?? process.env;
  const dirs = [join(o.home, ".claude", "skills"), join(o.home, ".agents", "skills")];
  if (await lstat(join(o.home, ".claude-personal")).then(() => true, () => false)) dirs.push(join(o.home, ".claude-personal", "skills"));
  if (env.CLAUDE_CONFIG_DIR) dirs.push(join(resolve(env.CLAUDE_CONFIG_DIR), "skills"));
  if (env.CODEX_HOME) dirs.push(join(resolve(env.CODEX_HOME), "skills"));
  return { skillDirs: [...new Set(dirs)], binDir: join(o.home, ".local", "bin") };
}

const manifestPath = (home: string) => join(home, ".qualityguard", "global.json");

async function readManifest(home: string): Promise<GlobalManifest | undefined> {
  const text = await readFile(manifestPath(home), "utf8").catch(() => undefined);
  return text === undefined ? undefined : (JSON.parse(text) as GlobalManifest);
}

async function linkTarget(path: string): Promise<string | undefined> {
  const st = await lstat(path).catch(() => undefined);
  if (!st?.isSymbolicLink()) return undefined;
  return resolve(dirname(path), await readlink(path));
}

function shimBody(frameworkRoot: string): string {
  const root = JSON.stringify(frameworkRoot);
  return [
    "#!/bin/sh",
    shimMarker,
    `ROOT=${root}`,
    'MAIN="$ROOT/apps/cli/dist/src/main.js"',
    'if [ ! -f "$MAIN" ]; then',
    '  echo "QualityGuard is installed globally but its CLI is not built at $ROOT. Run: bash $ROOT/scripts/setup.sh --global" >&2',
    "  exit 3",
    "fi",
    'command -v node >/dev/null 2>&1 || { echo "QualityGuard needs Node.js 22 or newer on PATH" >&2; exit 3; }',
    'exec node "$MAIN" "$@"',
    ""
  ].join("\n");
}

export async function installGlobal(o: GlobalOptions): Promise<GlobalResult> {
  const root = resolve(o.frameworkRoot);
  const source = join(root, "skills", globalSkillName);
  const version = (await readFile(join(root, "VERSION"), "utf8")).trim();
  const { skillDirs, binDir } = await globalTargets(o);
  const previous = await readManifest(o.home);
  const actions: string[] = [];
  const problems: string[] = [];
  const links: string[] = [];
  await lstat(join(source, "SKILL.md")).catch(() => problems.push(`missing ${join(source, "SKILL.md")}`));
  if (problems.length > 0) return { actions, problems };
  for (const dir of skillDirs) {
    const dest = join(dir, globalSkillName);
    const existing = await lstat(dest).catch(() => undefined);
    if (existing) {
      const target = await linkTarget(dest);
      const ours = target !== undefined && (target === source || (previous !== undefined && target === join(previous.frameworkRoot, "skills", globalSkillName)));
      if (!ours) {
        problems.push(`skipped ${dest}: exists and is not managed by QualityGuard`);
        continue;
      }
      if (!o.dryRun) await rm(dest);
    }
    if (!o.dryRun) {
      await mkdir(dir, { recursive: true });
      await symlink(source, dest, "dir");
    }
    links.push(dest);
    actions.push(`${existing ? "updated" : "linked"} ${dest}`);
  }
  const shimPath = join(binDir, "qualityguard");
  const existingShim = await readFile(shimPath, "utf8").catch(() => undefined);
  let shim: string | undefined;
  if (existingShim !== undefined && !existingShim.includes(shimMarker)) problems.push(`skipped ${shimPath}: exists and is not managed by QualityGuard`);
  else {
    const body = shimBody(root);
    if (!o.dryRun) {
      await mkdir(binDir, { recursive: true });
      await writeFile(shimPath, body, { mode: 0o755 });
      await chmod(shimPath, 0o755);
    }
    shim = shimPath;
    if (existingShim !== body) actions.push(`${existingShim === undefined ? "created" : "updated"} ${shimPath}`);
  }
  if (!o.dryRun) {
    const manifest: GlobalManifest = { version, frameworkRoot: root, links, ...(shim ? { shim } : {}) };
    await mkdir(dirname(manifestPath(o.home)), { recursive: true });
    await writeFile(manifestPath(o.home), JSON.stringify(manifest, null, 2) + "\n");
  }
  const onPath = ((o.env ?? process.env).PATH ?? "").split(delimiter).includes(binDir);
  if (!onPath) problems.push(`${binDir} is not on PATH; add it so agents can run qualityguard`);
  return { actions, problems };
}

export async function uninstallGlobal(o: GlobalOptions): Promise<GlobalResult> {
  const manifest = await readManifest(o.home);
  if (!manifest) return { actions: ["nothing to uninstall: no global QualityGuard installation recorded"], problems: [] };
  const actions: string[] = [];
  const problems: string[] = [];
  const source = join(manifest.frameworkRoot, "skills", globalSkillName);
  for (const link of manifest.links) {
    const target = await linkTarget(link);
    if (target === source) {
      if (!o.dryRun) await rm(link);
      actions.push(`removed ${link}`);
    } else if (await lstat(link).then(() => true, () => false)) problems.push(`kept ${link}: no longer a QualityGuard link`);
  }
  if (manifest.shim) {
    const text = await readFile(manifest.shim, "utf8").catch(() => undefined);
    if (text?.includes(shimMarker)) {
      if (!o.dryRun) await rm(manifest.shim);
      actions.push(`removed ${manifest.shim}`);
    }
  }
  if (!o.dryRun) {
    await rm(manifestPath(o.home));
    const dir = dirname(manifestPath(o.home));
    if ((await readdir(dir).catch(() => ["x"])).length === 0) await rm(dir, { recursive: true });
  }
  return { actions, problems };
}

export async function globalStatus(o: GlobalOptions): Promise<GlobalStatus> {
  const frameworkVersion = (await readFile(join(resolve(o.frameworkRoot), "VERSION"), "utf8")).trim();
  const manifest = await readManifest(o.home);
  const problems: string[] = [];
  if (!manifest) {
    return { installed: false, current: false, frameworkVersion, cliBuilt: false, binOnPath: false, links: [], problems: ["not installed: run bash scripts/setup.sh --global from the QualityGuard repository"] };
  }
  const source = join(manifest.frameworkRoot, "skills", globalSkillName);
  const links: GlobalStatus["links"] = [];
  for (const path of manifest.links) {
    const valid = (await linkTarget(path)) === source && (await lstat(join(path, "SKILL.md")).then(() => true, () => false));
    links.push({ path, valid });
    if (!valid) problems.push(`broken or replaced skill link ${path}`);
  }
  const cliBuilt = await lstat(join(manifest.frameworkRoot, "apps/cli/dist/src/main.js")).then(() => true, () => false);
  if (!cliBuilt) problems.push(`CLI is not built at ${manifest.frameworkRoot}: run bash ${manifest.frameworkRoot}/scripts/setup.sh --global`);
  const shim = manifest.shim ? { path: manifest.shim, present: (await readFile(manifest.shim, "utf8").catch(() => "")).includes(shimMarker) } : undefined;
  if (shim && !shim.present) problems.push(`global command missing at ${shim.path}`);
  const binOnPath = manifest.shim ? ((o.env ?? process.env).PATH ?? "").split(delimiter).includes(dirname(manifest.shim)) : false;
  if (manifest.shim && !binOnPath) problems.push(`${dirname(manifest.shim)} is not on PATH`);
  if (manifest.frameworkRoot !== resolve(o.frameworkRoot)) problems.push(`installed from ${manifest.frameworkRoot}, not from this repository`);
  return { installed: true, current: manifest.version === frameworkVersion, frameworkRoot: manifest.frameworkRoot, version: manifest.version, frameworkVersion, cliBuilt, binOnPath, links, ...(shim ? { shim } : {}), problems };
}
