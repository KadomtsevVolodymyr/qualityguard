import { readFile, stat, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import type { ValidatorHit } from "./validators/types.js";

export interface CacheEntry {
  at: string;
  listSig: string;
  reads: Record<string, string>;
  hits: ValidatorHit[];
}

export interface ResultCache {
  version: 1;
  frameworkVersion: string;
  entries: Record<string, CacheEntry>;
}

export const emptyCache = (frameworkVersion: string): ResultCache => ({ version: 1, frameworkVersion, entries: {} });

export async function loadCache(path: string, frameworkVersion: string): Promise<ResultCache> {
  try {
    const parsed = JSON.parse(await readFile(path, "utf8")) as ResultCache;
    return parsed.version === 1 && parsed.frameworkVersion === frameworkVersion ? parsed : emptyCache(frameworkVersion);
  } catch {
    return emptyCache(frameworkVersion);
  }
}

export async function saveCache(path: string, cache: ResultCache): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(cache));
}

export async function fileSignature(root: string, relative: string): Promise<string> {
  const path = join(root, relative);
  const s = await stat(path).catch(() => undefined);
  if (!s) return "missing";
  if (s.size > 2 * 1024 * 1024) return `${s.size}:${Math.trunc(s.mtimeMs)}`;
  const content = await readFile(path).catch(() => undefined);
  return content ? `${s.size}:${createHash("sha256").update(content).digest("hex").slice(0, 16)}` : "unreadable";
}

export function listSignature(files: readonly string[], technologies: readonly string[]): string {
  return createHash("sha256").update(files.join("\n")).update("\u0000").update(technologies.join(",")).digest("hex").slice(0, 16);
}

const volatilePrefixes = new Set(["SEC", "SUP", "AUT", "ATZ", "SES", "PRV", "APL", "GPL", "PAY", "SUB"]);
export const volatileMaxAgeMs = 24 * 60 * 60 * 1000;

export function maxAgeFor(ruleId: string): number {
  return volatilePrefixes.has(ruleId.split("-")[0] ?? "") ? volatileMaxAgeMs : 7 * volatileMaxAgeMs;
}

export async function entryIsValid(entry: CacheEntry, root: string, listSig: string, ruleId: string, now: Date): Promise<boolean> {
  if (entry.listSig !== listSig) return false;
  if (now.getTime() - new Date(entry.at).getTime() > maxAgeFor(ruleId)) return false;
  for (const [path, sig] of Object.entries(entry.reads)) {
    if ((await fileSignature(root, path)) !== sig) return false;
  }
  return true;
}
