import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import type { Source } from "./sources.js";

export const allowedHosts: ReadonlySet<string> = new Set(["developer.apple.com", "support.google.com", "developer.android.com", "play.google.com"]);

export const snapshotSchema = z.object({
  fetchedAt: z.string(),
  status: z.enum(["ok", "http-error", "network-error", "blocked-host"]),
  httpStatus: z.number().optional(),
  contentBytes: z.number().optional(),
  textChars: z.number().optional(),
  likelyScriptRendered: z.boolean().optional(),
  sha256: z.string().optional(),
  error: z.string().optional()
});

export const fingerprintStoreSchema = z.record(z.object({ url: z.string(), history: z.array(snapshotSchema) }));
export const reviewStoreSchema = z.record(z.object({ reviewedOn: z.string(), reviewer: z.string(), fingerprint: z.string(), attested: z.boolean().optional() }));

export type Snapshot = z.infer<typeof snapshotSchema>;
export type FingerprintStore = z.infer<typeof fingerprintStoreSchema>;
export type ReviewStore = z.infer<typeof reviewStoreSchema>;

export type Fetcher = (url: string) => Promise<{ status: number; body: Uint8Array }>;

export const defaultFetcher: Fetcher = async (url) => {
  let current = url;
  for (let hop = 0; hop < 5; hop += 1) {
    if (!allowedHosts.has(new URL(current).hostname)) throw new Error(`redirect to a host outside the allowlist: ${new URL(current).hostname}`);
    const response = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(30_000), headers: { "user-agent": "qualityguard-policy-sync" } });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      current = new URL(location, current).toString();
      continue;
    }
    return { status: response.status, body: new Uint8Array(await response.arrayBuffer()) };
  }
  throw new Error("too many redirects");
};

export async function readJson<T>(path: string, schema: z.ZodType<T>, fallback: T): Promise<T> {
  const text = await readFile(path, "utf8").catch(() => undefined);
  if (text === undefined) return fallback;
  return schema.parse(JSON.parse(text));
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value, null, 2) + "\n");
}

function visibleTextLength(html: string): number {
  return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;
}

export async function snapshotSource(source: Source, fetcher: Fetcher, now: Date): Promise<Snapshot> {
  const fetchedAt = now.toISOString();
  const host = new URL(source.url).hostname;
  if (!allowedHosts.has(host)) return { fetchedAt, status: "blocked-host", error: `host ${host} is not on the allowlist` };
  try {
    const { status, body } = await fetcher(source.url);
    if (status < 200 || status >= 300) return { fetchedAt, status: "http-error", httpStatus: status };
    const text = new TextDecoder().decode(body);
    const textChars = visibleTextLength(text);
    return {
      fetchedAt,
      status: "ok",
      httpStatus: status,
      contentBytes: body.byteLength,
      textChars,
      likelyScriptRendered: textChars < 2000,
      sha256: createHash("sha256").update(body).digest("hex")
    };
  } catch (error) {
    return { fetchedAt, status: "network-error", error: (error as Error).message };
  }
}

export async function syncPolicies(sources: readonly Source[], store: FingerprintStore, fetcher: Fetcher, now: Date, only?: readonly string[]): Promise<FingerprintStore> {
  const next: FingerprintStore = JSON.parse(JSON.stringify(store));
  const targets = sources.filter((s) => (only ? only.includes(s.id) : ["apple", "google"].includes(s.provider)));
  for (const source of targets) {
    const snap = await snapshotSource(source, fetcher, now);
    const entry = next[source.id] ?? { url: source.url, history: [] };
    entry.url = source.url;
    entry.history.push(snap);
    entry.history = entry.history.slice(-10);
    next[source.id] = entry;
  }
  return next;
}

export interface PolicyDiff {
  sourceId: string;
  change: "changed" | "unchanged" | "new" | "unavailable";
}

export function diffPolicies(store: FingerprintStore): PolicyDiff[] {
  return Object.entries(store).map(([sourceId, entry]) => {
    const ok = entry.history.filter((h) => h.status === "ok" && h.sha256);
    const last = entry.history[entry.history.length - 1];
    if (!last || last.status !== "ok") return { sourceId, change: "unavailable" as const };
    if (ok.length < 2) return { sourceId, change: "new" as const };
    return { sourceId, change: ok[ok.length - 2]?.sha256 === last.sha256 ? ("unchanged" as const) : ("changed" as const) };
  });
}

export type PolicyState = "verified-current" | "stale" | "changed-since-review" | "never-reviewed" | "unreadable-by-sync";

export interface PolicyStatusRow {
  sourceId: string;
  state: PolicyState;
  detail: string;
}

export function policyStatus(sources: readonly Source[], store: FingerprintStore, reviews: ReviewStore, now: Date, maxAgeDays: number): PolicyStatusRow[] {
  return sources
    .filter((s) => ["apple", "google"].includes(s.provider))
    .map((s) => {
      const review = reviews[s.id];
      const last = store[s.id]?.history.at(-1);
      if (!review) return { sourceId: s.id, state: "never-reviewed" as const, detail: "no human review recorded" };
      const age = (now.getTime() - new Date(`${review.reviewedOn}T00:00:00Z`).getTime()) / 86_400_000;
      if (last?.status === "ok" && last.sha256 && last.sha256 !== review.fingerprint) return { sourceId: s.id, state: "changed-since-review" as const, detail: `content changed after review on ${review.reviewedOn}` };
      if (age > maxAgeDays) return { sourceId: s.id, state: "stale" as const, detail: `reviewed ${Math.floor(age)} days ago` };
      if (last && last.status === "ok" && last.likelyScriptRendered) return { sourceId: s.id, state: "unreadable-by-sync" as const, detail: "page is script-rendered; fingerprint only tracks the shell" };
      return { sourceId: s.id, state: "verified-current" as const, detail: `reviewed ${review.reviewedOn} by ${review.reviewer}` };
    });
}

export function recordReview(store: FingerprintStore, reviews: ReviewStore, sourceId: string, reviewer: string, now: Date, attested = false): ReviewStore {
  const last = store[sourceId]?.history.at(-1);
  if (!last || last.status !== "ok" || !last.sha256) throw new Error(`No successful fingerprint for ${sourceId}; run policies sync first`);
  if (last.likelyScriptRendered && !attested) throw new Error(`${sourceId} is script-rendered; the fetched content cannot support a verification claim. A human who read the live page may record it with attestation.`);
  return { ...reviews, [sourceId]: { reviewedOn: now.toISOString().slice(0, 10), reviewer, fingerprint: last.sha256, ...(attested ? { attested: true } : {}) } };
}
