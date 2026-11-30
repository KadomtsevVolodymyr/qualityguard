import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readdir, readFile, realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";

export interface ScanLimits {
  maxFileBytes: number;
  maxCacheBytes: number;
  maxTotalReadBytes: number;
  maxDepth: number;
  concurrency: number;
}

export const defaultScanLimits: ScanLimits = {
  maxFileBytes: 2 * 1024 * 1024,
  maxCacheBytes: 64 * 1024 * 1024,
  maxTotalReadBytes: 2 * 1024 * 1024 * 1024,
  maxDepth: 12,
  concurrency: 16
};

export interface ScanSettings {
  excludePaths?: readonly string[];
  includePaths?: readonly string[];
  useGitignore?: boolean;
  useGit?: boolean;
  reportsDirectory?: string;
  limits?: Partial<ScanLimits>;
}

export interface ExcludedDirectory {
  path: string;
  reason: string;
}

export interface LargeFile {
  path: string;
  bytes: number;
}

export interface ScanSummary {
  mode: "git+walk" | "walk";
  discoveryMs: number;
  directoriesVisited: number;
  directoriesExcluded: number;
  excludedDirectories: ExcludedDirectory[];
  excludedDirectoriesTruncated: boolean;
  filesIncluded: number;
  filesExcluded: number;
  includedBytes: number;
  symlinkedFilesIncluded: number;
  symlinksSkipped: Array<{ path: string; reason: string }>;
  directoriesBeyondDepth: string[];
  unreadableDirectories: string[];
  largestFiles: LargeFile[];
  limits: ScanLimits;
  unavailable: string[];
}

export interface ScanResult {
  files: string[];
  sizes: Map<string, number>;
  summary: ScanSummary;
}

interface Pattern {
  re: RegExp;
  negate: boolean;
  literal: string[];
  anchored: boolean;
}

const alwaysExcludedDirs = new Map<string, string>(
  [
    [".git", "version control metadata"],
    ["node_modules", "package manager dependencies"],
    [".dart_tool", "Dart tool cache"],
    ["Pods", "CocoaPods dependencies"],
    [".gradle", "Gradle cache"],
    ["DerivedData", "Xcode build output"],
    [".next", "Next.js build output"],
    [".nuxt", "Nuxt build output"],
    [".output", "Nitro build output"],
    [".svelte-kit", "SvelteKit build output"],
    [".angular", "Angular cache"],
    [".expo", "Expo cache"],
    [".turbo", "Turborepo cache"],
    [".nx", "Nx cache"],
    [".parcel-cache", "Parcel cache"],
    [".vercel", "Vercel build output"],
    [".serverless", "Serverless build output"],
    [".terraform", "Terraform provider cache"],
    [".venv", "Python virtual environment"],
    ["__pycache__", "Python bytecode cache"],
    [".pytest_cache", "pytest cache"],
    [".mypy_cache", "mypy cache"],
    [".ruff_cache", "ruff cache"],
    [".tox", "tox environments"],
    [".eggs", "Python build output"],
    [".pub-cache", "Dart package cache"],
    [".pnpm-store", "pnpm store"],
    [".npm", "npm cache"],
    [".cache", "tool cache"],
    [".symlinks", "generated plugin symlinks"],
    [".cxx", "native build cache"],
    [".swiftpm", "Swift package manager state"],
    [".stack-work", "Haskell build output"],
    [".nyc_output", "coverage output"],
    ["xcuserdata", "Xcode per-user state"],
    [".tmp", "temporary directory"],
    [".temp", "temporary directory"],
    [".qualityguard", "previous audit reports and caches"]
  ]
);

const buildOutputDirs = new Set(["build", "dist", "out", "target", "coverage"]);

const buildMarkerNames = new Set([
  "pubspec.yaml",
  "package.json",
  "build.gradle",
  "build.gradle.kts",
  "settings.gradle",
  "settings.gradle.kts",
  "pom.xml",
  "Cargo.toml",
  "CMakeLists.txt",
  "setup.py",
  "pyproject.toml",
  "Package.swift",
  "go.mod",
  "Podfile",
  "tsconfig.json",
  "Gemfile"
]);
const buildMarkerExtensions = /\.(xcodeproj|xcworkspace|csproj|sln)$/;

const gitignoreProtectedDirs = new Set([".github", ".circleci", ".gitlab", "fastlane", "test", "tests", "integration_test", "test_driver", "migrations", "supabase", "firebase"]);

const textLikeExtension = /\.(dart|[cm]?[jt]sx?|vue|svelte|astro|swift|mm?|kt|java|py|go|rb|php|cs|rs|html|ya?ml|json|xml|plist|gradle|sql|prisma|proto|arb|toml|properties|env|gitignore|sh|kts|rules|md|txt)$|(^|\/)(Dockerfile|Jenkinsfile|Podfile|Gemfile)$/;
const binaryAssetExtension = /\.(png|jpe?g|gif|webp|avif|heic|ico|icns|bmp|tiff?|psd|svgz|mp4|m4v|mov|avi|mkv|webm|mp3|wav|m4a|aac|flac|ogg|zip|gz|tgz|bz2|xz|7z|rar|jar|aar|apk|aab|ipa|dmg|pdf|ttf|otf|woff2?|eot|stl|glb|gltf|obj|fbx|usdz|so|dylib|a|o|class|dex|exe|dll|bin|sqlite|db|realm)$/i;
const maxExcludedRecords = 400;
const maxGitOutputBytes = 64 * 1024 * 1024;
const maxIgnoreFileBytes = 256 * 1024;

function globToRegex(glob: string): string {
  let out = "";
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i] as string;
    if (c === "*") {
      if (glob[i + 1] === "*") {
        if (glob[i + 2] === "/") {
          out += "(?:.*/)?";
          i += 2;
        } else {
          out += ".*";
          i += 1;
        }
      } else out += "[^/]*";
    } else if (c === "?") out += "[^/]";
    else out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return out;
}

export function compilePattern(raw: string): Pattern | undefined {
  let p = raw.trim();
  if (p === "" || p.startsWith("#")) return undefined;
  const negate = p.startsWith("!");
  if (negate) p = p.slice(1);
  p = p.replace(/^\.\//, "");
  const leadingSlash = p.startsWith("/");
  if (leadingSlash) p = p.slice(1);
  p = p.replace(/(\/\*{1,2}|\/)+$/, "");
  if (p === "") return undefined;
  const anchored = leadingSlash || p.includes("/");
  const core = globToRegex(p);
  const literal: string[] = [];
  for (const segment of p.split("/")) {
    if (/[*?]/.test(segment)) break;
    literal.push(segment);
  }
  return { re: new RegExp(anchored ? `^${core}$` : `^(?:.*/)?${core}$`), negate, literal, anchored };
}

export function compilePatterns(raws: readonly string[]): Pattern[] {
  const out: Pattern[] = [];
  for (const raw of raws) {
    const compiled = compilePattern(raw);
    if (compiled) out.push(compiled);
  }
  return out;
}

function matchesAny(patterns: readonly Pattern[], rel: string): boolean {
  return patterns.some((p) => p.re.test(rel));
}

function mayContainIncluded(includes: readonly Pattern[], rel: string): boolean {
  const parts = rel.split("/");
  return includes.some((p) => {
    if (!p.anchored) return true;
    const n = Math.min(parts.length, p.literal.length);
    for (let i = 0; i < n; i += 1) if (parts[i] !== p.literal[i]) return false;
    return true;
  });
}

interface IgnoreLayer {
  base: string;
  patterns: Pattern[];
}

function ignoredByLayers(layers: readonly IgnoreLayer[], rel: string): boolean {
  let ignored = false;
  for (const layer of layers) {
    const local = layer.base === "" ? rel : rel.startsWith(`${layer.base}/`) ? rel.slice(layer.base.length + 1) : undefined;
    if (local === undefined) continue;
    for (const p of layer.patterns) if (p.re.test(local)) ignored = !p.negate;
  }
  return ignored;
}

async function readIgnoreFile(path: string): Promise<string[]> {
  const info = await stat(path).catch(() => undefined);
  if (!info || !info.isFile() || info.size > maxIgnoreFileBytes) return [];
  return (await readFile(path, "utf8").catch(() => "")).split(/\r?\n/);
}

function gitIgnoredDirectories(root: string): Promise<Set<string> | undefined> {
  return new Promise((resolvePromise) => {
    const child = spawn("git", ["-C", root, "ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--directory"], { stdio: ["ignore", "pipe", "ignore"] });
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    const done = (value: Set<string> | undefined): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolvePromise(value);
    };
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      done(undefined);
    }, 30_000);
    child.stdout.on("data", (c: Buffer) => {
      size += c.length;
      if (size > maxGitOutputBytes) {
        child.kill("SIGKILL");
        done(undefined);
        return;
      }
      chunks.push(c);
    });
    child.on("error", () => done(undefined));
    child.on("close", (code) => {
      if (code !== 0) return done(undefined);
      const dirs = new Set<string>();
      for (const entry of Buffer.concat(chunks).toString("utf8").split("\0")) if (entry.endsWith("/")) dirs.add(entry.slice(0, -1));
      done(dirs);
    });
  });
}

export interface ResolvedScan {
  root: string;
  excludes: Pattern[];
  includes: Pattern[];
  useGitignore: boolean;
  useGit: boolean;
  limits: ScanLimits;
}

export async function resolveScan(root: string, settings: ScanSettings = {}): Promise<ResolvedScan> {
  const ignoreLines = await readIgnoreFile(join(root, ".qualityguardignore"));
  const excludeRaw: string[] = [...(settings.excludePaths ?? [])];
  const includeRaw: string[] = [...(settings.includePaths ?? [])];
  for (const line of ignoreLines) {
    const t = line.trim();
    if (t.startsWith("!")) includeRaw.push(t.slice(1));
    else excludeRaw.push(t);
  }
  if (settings.reportsDirectory && !settings.reportsDirectory.startsWith("/") && !settings.reportsDirectory.includes("..")) excludeRaw.push(settings.reportsDirectory);
  const limits: ScanLimits = { ...defaultScanLimits };
  for (const [key, value] of Object.entries(settings.limits ?? {})) if (typeof value === "number" && value > 0) (limits as unknown as Record<string, number>)[key] = value;
  return { root, excludes: compilePatterns(excludeRaw), includes: compilePatterns(includeRaw), useGitignore: settings.useGitignore !== false, useGit: settings.useGit !== false, limits };
}

interface DirTask {
  rel: string;
  real: string;
  depth: number;
  mode: "normal" | "forced" | "partial";
  layers: IgnoreLayer[];
}

export async function scanTree(scan: ResolvedScan): Promise<ScanResult> {
  const started = Date.now();
  const { root, includes, limits } = scan;
  const realRoot = await realpath(root).catch(() => root);
  const gitDirs = scan.useGit && scan.useGitignore ? await gitIgnoredDirectories(root) : undefined;
  const files: string[] = [];
  const sizes = new Map<string, number>();
  const excluded: ExcludedDirectory[] = [];
  const summary: ScanSummary = {
    mode: gitDirs ? "git+walk" : "walk",
    discoveryMs: 0,
    directoriesVisited: 0,
    directoriesExcluded: 0,
    excludedDirectories: excluded,
    excludedDirectoriesTruncated: false,
    filesIncluded: 0,
    filesExcluded: 0,
    includedBytes: 0,
    symlinkedFilesIncluded: 0,
    symlinksSkipped: [],
    directoriesBeyondDepth: [],
    unreadableDirectories: [],
    largestFiles: [],
    limits,
    unavailable: ["repositorySizeBytes (measuring it requires walking excluded directories)", "excludedFileCount inside pruned directories (pruned directories are never entered)"]
  };
  const noteExcluded = (path: string, reason: string): void => {
    summary.directoriesExcluded += 1;
    if (excluded.length < maxExcludedRecords) excluded.push({ path, reason });
    else summary.excludedDirectoriesTruncated = true;
  };
  const noteSkippedLink = (path: string, reason: string): void => {
    if (summary.symlinksSkipped.length < 100) summary.symlinksSkipped.push({ path, reason });
  };
  const stack: DirTask[] = [{ rel: "", real: realRoot, depth: 0, mode: "normal", layers: [] }];
  const largest: LargeFile[] = [];

  const processDir = async (task: DirTask): Promise<void> => {
    const entries = await readdir(join(root, task.rel), { withFileTypes: true }).catch(() => undefined);
    if (!entries) {
      summary.unreadableDirectories.push(task.rel);
      return;
    }
    summary.directoriesVisited += 1;
    const names = new Set(entries.map((e) => e.name));
    if (task.mode === "normal" && task.rel !== "" && names.has("pyvenv.cfg")) {
      summary.directoriesVisited -= 1;
      noteExcluded(task.rel, "Python virtual environment");
      return;
    }
    let layers = task.layers;
    if (scan.useGitignore && !gitDirs && task.mode === "normal" && names.has(".gitignore")) {
      const patterns = compilePatterns(await readIgnoreFile(join(root, task.rel, ".gitignore")));
      if (patterns.length > 0) layers = [...layers, { base: task.rel, patterns }];
    }
    const hasBuildMarker = [...names].some((n) => buildMarkerNames.has(n) || buildMarkerExtensions.test(n));
    const pendingFiles: Array<{ rel: string; link: boolean }> = [];
    for (const entry of entries) {
      const rel = task.rel === "" ? entry.name : `${task.rel}/${entry.name}`;
      if (entry.isSymbolicLink()) {
        const target = await stat(join(root, rel)).catch(() => undefined);
        if (!target) {
          noteSkippedLink(rel, "broken symbolic link");
        } else if (target.isDirectory()) {
          const real = await realpath(join(root, rel)).catch(() => undefined);
          noteSkippedLink(rel, real === undefined ? "unresolvable symbolic link" : real === realRoot || realRoot.startsWith(real + sep) ? "symbolic link cycle to an ancestor directory" : real.startsWith(realRoot + sep) ? "symbolic link to a directory already indexed at its real path" : "symbolic link to a directory outside the project root");
        } else if (target.isFile()) {
          const real = await realpath(join(root, rel)).catch(() => undefined);
          if (real !== undefined && real.startsWith(realRoot + sep)) {
            pendingFiles.push({ rel, link: true });
          } else noteSkippedLink(rel, "symbolic link to a file outside the project root");
        }
        continue;
      }
      if (entry.isDirectory()) {
        const included = includes.length > 0 && matchesAny(includes, rel) && !includes.every((p) => p.negate);
        let mode: DirTask["mode"] = task.mode === "forced" || included ? "forced" : "normal";
        if (task.mode === "partial") {
          if (included) mode = "forced";
          else if (includes.length > 0 && mayContainIncluded(includes, rel)) mode = "partial";
          else continue;
        } else if (mode === "normal") {
          let reason: string | undefined = alwaysExcludedDirs.get(entry.name);
          if (!reason && buildOutputDirs.has(entry.name) && hasBuildMarker) reason = "build output next to a project manifest";
          if (!reason && entry.name === "ephemeral" && /^(Flutter|flutter)$/.test(task.rel.slice(task.rel.lastIndexOf("/") + 1))) reason = "generated Flutter build files";
          if (!reason && (entry.name === "cache" || entry.name === "unplugged") && task.rel.endsWith(".yarn")) reason = "package manager cache";
          if (!reason && matchesAny(scan.excludes.filter((p) => !p.negate), rel)) reason = "excluded by configuration";
          if (!reason && scan.useGitignore && !gitignoreProtectedDirs.has(entry.name)) {
            if (gitDirs ? gitDirs.has(rel) : ignoredByLayers(layers, rel)) reason = ".gitignore";
          }
          if (reason) {
            if (includes.length > 0 && mayContainIncluded(includes, rel)) mode = "partial";
            else {
              noteExcluded(rel, reason);
              continue;
            }
          }
        }
        if (task.depth + 1 > limits.maxDepth) {
          if (summary.directoriesBeyondDepth.length < 100) summary.directoriesBeyondDepth.push(rel);
          continue;
        }
        stack.push({ rel, real: `${task.real}${sep}${entry.name}`, depth: task.depth + 1, mode, layers });
      } else if (entry.isFile()) pendingFiles.push({ rel, link: false });
    }
    for (const file of pendingFiles) {
      if (task.mode === "partial") {
        if (!(includes.length > 0 && matchesAny(includes, file.rel))) continue;
      } else if (task.mode === "normal" && scan.excludes.length > 0) {
        let drop = false;
        for (const p of scan.excludes) if (p.re.test(file.rel)) drop = !p.negate;
        if (drop && !(includes.length > 0 && matchesAny(includes, file.rel))) {
          summary.filesExcluded += 1;
          continue;
        }
      }
      const info = await (file.link ? stat : lstat)(join(root, file.rel)).catch(() => undefined);
      if (!info || !info.isFile()) continue;
      files.push(file.rel);
      sizes.set(file.rel, info.size);
      summary.filesIncluded += 1;
      summary.includedBytes += info.size;
      if (file.link) summary.symlinkedFilesIncluded += 1;
      if (largest.length < 10 || info.size > (largest[largest.length - 1]?.bytes ?? 0)) {
        largest.push({ path: file.rel, bytes: info.size });
        largest.sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path));
        if (largest.length > 10) largest.pop();
      }
    }
  };

  while (stack.length > 0) {
    const batch = stack.splice(-limits.concurrency);
    await Promise.all(batch.map(processDir));
  }
  files.sort();
  summary.largestFiles = largest;
  summary.excludedDirectories.sort((a, b) => a.path.localeCompare(b.path));
  summary.discoveryMs = Date.now() - started;
  return { files, sizes, summary };
}

export class ReadLimitError extends Error {
  constructor(
    readonly path: string,
    readonly reason: string
  ) {
    super(`${path}: ${reason}`);
    this.name = "ReadLimitError";
  }
}

export interface ReaderStats {
  bytesRead: number;
  binarySkipped: number;
  filesRead: number;
  readCalls: number;
  cacheHits: number;
  cacheLimitBytes: number;
  cachePeakBytes: number;
  cacheEvictions: number;
  unverified: Array<{ file: string; reason: string }>;
}

export interface BoundedReader {
  read(rel: string): Promise<string>;
  head(rel: string, maxBytes: number): Promise<string>;
  unverifiedReason(rel: string): string | undefined;
  stats(): ReaderStats;
}

function looksBinary(chunk: Buffer): boolean {
  if (chunk.length >= 2 && ((chunk[0] === 0xff && chunk[1] === 0xfe) || (chunk[0] === 0xfe && chunk[1] === 0xff))) return false;
  const n = Math.min(chunk.length, 8000);
  for (let i = 0; i < n; i += 1) if (chunk[i] === 0) return true;
  return false;
}

function decode(buffer: Buffer): string {
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) return buffer.subarray(2).toString("utf16le");
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) return buffer.subarray(3).toString("utf8");
  return buffer.toString("utf8");
}

export function createBoundedReader(root: string, limits: Partial<ScanLimits> = {}): BoundedReader {
  const max: ScanLimits = { ...defaultScanLimits, ...limits };
  const cache = new Map<string, { promise: Promise<string>; weight: number }>();
  const unverified = new Map<string, string>();
  const counters = { bytesRead: 0, readCalls: 0, cacheHits: 0, cacheBytes: 0, cachePeak: 0, evictions: 0 };
  const touched = new Set<string>();
  let binarySkipped = 0;

  const load = async (rel: string, cap: number | undefined): Promise<string> => {
    const path = join(root, rel);
    if (cap === undefined && binaryAssetExtension.test(rel)) {
      binarySkipped += 1;
      throw new ReadLimitError(rel, "non-source binary asset is not read as text");
    }
    const info = await stat(path);
    if (!info.isFile()) throw new ReadLimitError(rel, "not a regular file");
    if (cap === undefined && info.size > max.maxFileBytes) {
      const reason = `file is ${info.size} bytes, above the ${max.maxFileBytes} byte maxFileBytes limit`;
      unverified.set(rel, reason);
      throw new ReadLimitError(rel, reason);
    }
    const planned = cap === undefined ? info.size : Math.min(cap, info.size);
    if (counters.bytesRead + planned > max.maxTotalReadBytes) {
      const reason = `total read budget of ${max.maxTotalReadBytes} bytes is exhausted`;
      unverified.set(rel, reason);
      throw new ReadLimitError(rel, reason);
    }
    const chunks: Buffer[] = [];
    let total = 0;
    const stream = createReadStream(path, { highWaterMark: 64 * 1024, ...(cap !== undefined ? { start: 0, end: Math.max(0, cap - 1) } : {}) });
    try {
      for await (const chunk of stream as AsyncIterable<Buffer>) {
        if (total === 0 && looksBinary(chunk)) {
          if (textLikeExtension.test(rel)) unverified.set(rel, "file with a text extension contains binary data and was not analyzed as text");
          else binarySkipped += 1;
          throw new ReadLimitError(rel, "binary file is not analyzed as text");
        }
        total += chunk.length;
        if (cap === undefined && total > max.maxFileBytes) {
          const reason = `file grew beyond the ${max.maxFileBytes} byte maxFileBytes limit while reading`;
          unverified.set(rel, reason);
          throw new ReadLimitError(rel, reason);
        }
        chunks.push(chunk);
      }
    } finally {
      stream.destroy();
      counters.bytesRead += total;
    }
    return decode(Buffer.concat(chunks, total));
  };

  const evict = (): void => {
    for (const [key, entry] of cache) {
      if (counters.cacheBytes <= max.maxCacheBytes) break;
      if (entry.weight === 0) continue;
      counters.cacheBytes -= entry.weight;
      cache.delete(key);
      counters.evictions += 1;
    }
  };

  return {
    read(rel) {
      counters.readCalls += 1;
      const existing = cache.get(rel);
      if (existing) {
        counters.cacheHits += 1;
        cache.delete(rel);
        cache.set(rel, existing);
        return existing.promise;
      }
      touched.add(rel);
      const entry = { promise: Promise.resolve(""), weight: 0 };
      entry.promise = load(rel, undefined).then(
        (text) => {
          const weight = text.length * 2;
          if (weight <= max.maxCacheBytes && cache.get(rel) === entry) {
            entry.weight = weight;
            counters.cacheBytes += weight;
            evict();
            counters.cachePeak = Math.max(counters.cachePeak, counters.cacheBytes);
          } else if (cache.get(rel) === entry) cache.delete(rel);
          return text;
        },
        (error) => {
          if (cache.get(rel) === entry) cache.delete(rel);
          throw error;
        }
      );
      cache.set(rel, entry);
      return entry.promise;
    },
    async head(rel, maxBytes) {
      counters.readCalls += 1;
      touched.add(rel);
      return load(rel, maxBytes);
    },
    unverifiedReason: (rel) => unverified.get(rel),
    stats: () => ({
      bytesRead: counters.bytesRead,
      binarySkipped,
      filesRead: touched.size,
      readCalls: counters.readCalls,
      cacheHits: counters.cacheHits,
      cacheLimitBytes: max.maxCacheBytes,
      cachePeakBytes: counters.cachePeak,
      cacheEvictions: counters.evictions,
      unverified: [...unverified].map(([file, reason]) => ({ file, reason })).sort((a, b) => a.file.localeCompare(b.file))
    })
  };
}

export async function hashFilesStreaming(root: string, files: readonly string[], maxContentBytes = 64 * 1024 * 1024): Promise<string> {
  const hash = createHash("sha256");
  for (const rel of files) {
    hash.update(rel).update("\0");
    const info = await stat(join(root, rel)).catch(() => undefined);
    if (!info || !info.isFile()) {
      hash.update("missing\0");
      continue;
    }
    if (info.size > maxContentBytes) {
      hash.update(`${info.size}:${Math.trunc(info.mtimeMs)}\0`);
      continue;
    }
    for await (const chunk of createReadStream(join(root, rel), { highWaterMark: 64 * 1024 }) as AsyncIterable<Buffer>) hash.update(chunk);
    hash.update("\0");
  }
  return hash.digest("hex");
}

export interface MemoryUsage {
  peakRssBytes: number;
  heapUsedBytes: number;
  rssBytes: number;
}

export function memoryUsage(): MemoryUsage {
  const usage = process.memoryUsage();
  return { peakRssBytes: process.resourceUsage().maxRSS * 1024, heapUsedBytes: usage.heapUsed, rssBytes: usage.rss };
}

export interface ResourceDiagnostics {
  scan: ScanSummary;
  io: ReaderStats & { discoveryBytesRead: number; planningBytesRead?: number };
  memory: MemoryUsage;
  planningMs?: number;
  unavailable: string[];
}
