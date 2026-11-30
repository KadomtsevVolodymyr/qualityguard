import { join } from "node:path";
import { createBoundedReader, resolveScan, scanTree, type ScanResult, type ScanSettings, type ScanSummary } from "./scan.js";
import { capabilityDetectors, technologyDetectors } from "./capabilities.js";

export type Confidence = "confirmed" | "high" | "medium" | "low";

export interface Detection {
  technology: string;
  confidence: Confidence;
  evidence: string[];
}

export interface Capability {
  name: string;
  evidence: string[];
}

export interface ProjectManifest {
  root: string;
  detections: Detection[];
  capabilities: Capability[];
  sourceFiles: string[];
  excludePaths?: string[];
  onlyFiles?: string[];
  scan?: ScanSummary;
}

const sourceExtensions = /\.(dart|tsx?|jsx?|vue|svelte|astro|swift|mm?|kt|java|py|go|rb|php|cs|rs|html|ya?ml|json|xml|plist|gradle|sql|prisma|proto|arb|toml)$|(^|\/)(Dockerfile|Jenkinsfile)$/;
const maxScannedBytes = 512 * 1024;

const scanResults = new WeakMap<ScanSummary, ScanResult>();
const discoveryReads = new WeakMap<ScanSummary, number>();

export function scanResultOf(manifest: ProjectManifest): ScanResult | undefined {
  return manifest.scan ? scanResults.get(manifest.scan) : undefined;
}

export function discoveryBytesOf(manifest: ProjectManifest): number {
  return manifest.scan ? (discoveryReads.get(manifest.scan) ?? 0) : 0;
}

export async function discoverProject(root: string, settings: ScanSettings = {}): Promise<ProjectManifest> {
  const resolved = await resolveScan(root, settings);
  const scanned = await scanTree(resolved);
  const reader = createBoundedReader(root, resolved.limits);
  const files = scanned.files.map((f) => join(root, f));
  const readText = (path: string): Promise<string> => reader.read(path.slice(root.length + 1)).catch(() => "");
  const readHead = (path: string): Promise<string> => reader.head(path.slice(root.length + 1), maxScannedBytes).catch(() => "");
  const rel = (path: string) => path.slice(root.length + 1);
  const byName = (name: string) => files.filter((f) => f.endsWith(`/${name}`));
  const detections = new Map<string, Detection>();
  const add = (technology: string, confidence: Confidence, evidence: string) => {
    const existing = detections.get(technology);
    if (existing) {
      existing.evidence.push(evidence);
      return;
    }
    detections.set(technology, { technology, confidence, evidence: [evidence] });
  };

  for (const file of byName("pubspec.yaml")) {
    const text = await readText(file);
    if (/^\s*flutter:\s*$/m.test(text) || /sdk:\s*flutter/.test(text)) add("flutter", "confirmed", rel(file));
    else add("dart", "high", rel(file));
  }
  for (const file of byName("package.json")) {
    let pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = {};
    try {
      pkg = JSON.parse(await readText(file));
    } catch {
      continue;
    }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const checks: Array<[string, string]> = [
      ["react-native", "react-native"],
      ["expo", "expo"],
      ["react", "react"],
      ["nextjs", "next"],
      ["vue", "vue"],
      ["angular", "@angular/core"],
      ["nestjs", "@nestjs/core"],
      ["express", "express"],
      ["firebase", "firebase"],
      ["supabase", "@supabase/supabase-js"],
      ["stripe", "stripe"]
    ];
    add("nodejs", "high", rel(file));
    for (const [tech, dep] of checks) if (deps[dep]) add(tech, "high", `${rel(file)} dependency ${dep}`);
  }
  for (const file of byName("pubspec.yaml")) {
    const text = await readText(file);
    if (/^\s*firebase_core:/m.test(text)) add("firebase", "high", `${rel(file)} dependency firebase_core`);
    if (/^\s*supabase_flutter:/m.test(text)) add("supabase", "high", `${rel(file)} dependency supabase_flutter`);
    if (/^\s*(purchases_flutter|in_app_purchase):/m.test(text)) add("subscriptions-or-iap", "medium", `${rel(file)} purchase dependency`);
  }
  for (const file of files) {
    if (file.endsWith("AndroidManifest.xml")) add("android", "confirmed", rel(file));
    if (file.endsWith("Info.plist")) add("ios", "confirmed", rel(file));
    if (file.endsWith("Package.swift")) add("swift", "confirmed", rel(file));
    if (file.endsWith("requirements.txt") || file.endsWith("pyproject.toml")) {
      add("python", "high", rel(file));
      const text = await readText(file);
      if (/fastapi/i.test(text)) add("fastapi", "high", rel(file));
      if (/django/i.test(text)) add("django", "high", rel(file));
    }
    if (file.endsWith("Dockerfile")) add("docker", "confirmed", rel(file));
  }
  const sourceFiles = files.filter((f) => sourceExtensions.test(f)).sort();
  const capabilities = new Map<string, Capability>();
  const note = (name: string, file: string) => {
    const entry = capabilities.get(name) ?? { name, evidence: [] };
    if (entry.evidence.length < 20) entry.evidence.push(rel(file));
    capabilities.set(name, entry);
  };
  const detectors = [...technologyDetectors, ...capabilityDetectors];
  const chunkSize = 32;
  for (let at = 0; at < sourceFiles.length; at += chunkSize) {
    const chunk = sourceFiles.slice(at, at + chunkSize);
    const texts = await Promise.all(chunk.map((file) => (detectors.some((d) => d.content && (!d.path || d.path.test(file))) ? readHead(file) : Promise.resolve(""))));
    chunk.forEach((file, i) => {
      const text = texts[i] ?? "";
      for (const tech of technologyDetectors) {
        if (tech.path && !tech.path.test(file)) continue;
        if (tech.content) {
          if (!tech.content.test(text)) continue;
        } else if (!tech.path) continue;
        add(tech.technology, "high", rel(file));
      }
      for (const d of capabilityDetectors) {
        if (d.path && !d.path.test(file)) continue;
        if (d.content && !d.content.test(text)) continue;
        if (!d.path && !d.content) continue;
        note(d.name, file);
      }
    });
  }
  scanResults.set(scanned.summary, scanned);
  discoveryReads.set(scanned.summary, reader.stats().bytesRead);
  return {
    root,
    detections: [...detections.values()].sort((a, b) => a.technology.localeCompare(b.technology)),
    capabilities: [...capabilities.values()],
    sourceFiles: sourceFiles.map(rel),
    scan: scanned.summary
  };
}
