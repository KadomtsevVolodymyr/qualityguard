import { scanResultOf } from "../discovery.js";
import { compilePatterns, resolveScan, scanTree } from "../scan.js";
import type { ValidatorContext } from "./types.js";

const listings = new WeakMap<ValidatorContext["manifest"], Promise<string[]>>();

export function projectFiles(context: ValidatorContext): Promise<string[]> {
  const cached = listings.get(context.manifest);
  if (cached) return cached;
  const pending = (async () => {
    const existing = scanResultOf(context.manifest);
    const scanned = existing ?? (await scanTree(await resolveScan(context.manifest.root, { excludePaths: context.manifest.excludePaths ?? [] })));
    const extra = existing ? [] : compilePatterns(context.manifest.excludePaths ?? []);
    const skip = (f: string) => extra.some((p) => p.re.test(f)) || /\.(md|mdx|txt|rst|adoc)$/i.test(f);
    const only = context.manifest.onlyFiles ? new Set(context.manifest.onlyFiles) : undefined;
    return scanned.files.filter((f) => !skip(f) && (only === undefined || only.has(f)));
  })();
  listings.set(context.manifest, pending);
  return pending;
}

export async function filesWhere(context: ValidatorContext, predicate: (rel: string) => boolean): Promise<string[]> {
  return (await projectFiles(context)).filter(predicate);
}

export function readText(context: ValidatorContext, rel: string): Promise<string> {
  return context.readFile(rel).catch(() => "");
}

export const basename = (rel: string): string => rel.slice(rel.lastIndexOf("/") + 1);

export const isTestPath = (rel: string): boolean =>
  /(^|\/)(__tests__|tests?|specs?)\//i.test(rel) || /\.(test|spec)\.[^/]+$/i.test(rel);

export const isDocOrLock = (rel: string): boolean =>
  /\.(md|mdx|txt|rst|adoc)$/i.test(rel) || /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|Podfile\.lock|Gemfile\.lock|poetry\.lock)$|\.lock$/i.test(rel);

export const isEnvFile = (rel: string): boolean => /^(\.env(\..+)?|.+\.env)$/.test(basename(rel));

export const isExampleEnvFile = (rel: string): boolean => /(example|sample|template|dist|defaults?)$/i.test(basename(rel));

export const isDockerfile = (rel: string): boolean => /^(Dockerfile|Containerfile)(\..+)?$|\.dockerfile$/i.test(basename(rel));

export const isCodeFile = (rel: string): boolean =>
  /\.(?:[cm]?[jt]sx?|vue|svelte|astro|html|py|rb|php|go|java|kt|swift|dart|cs|rs)$/i.test(rel);

export function isPlaceholder(value: string): boolean {
  const v = value.trim();
  return (
    v.length === 0 ||
    /\$\{|\$[A-Za-z_]|^<|\*{3}|X{4,}|x{4,}/.test(v) ||
    /^(?:your|change|example|placeholder|dummy|replace|todo|sample|test|secret|xxx|none|null|empty|false|true)/i.test(v) ||
    /^(.)\1+$/.test(v)
  );
}

export async function isGitignored(context: ValidatorContext, rel: string): Promise<boolean> {
  const ignore = await readText(context, ".gitignore");
  const name = basename(rel);
  for (const raw of ignore.split("\n")) {
    const pattern = raw.trim();
    if (pattern === "" || pattern.startsWith("#") || pattern.startsWith("!")) continue;
    const anchored = pattern.replace(/^\//, "").replace(/\/$/, "");
    if (anchored.includes("/")) {
      if (rel === anchored) return true;
      continue;
    }
    const source = anchored.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
    if (new RegExp(`^${source}$`).test(name)) return true;
  }
  return false;
}
