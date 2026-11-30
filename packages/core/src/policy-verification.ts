import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { z } from "zod";
import { allowedHosts, type Fetcher } from "./policy-sync.js";

export const verificationRecordSchema = z.object({
  sourceId: z.string(),
  url: z.string().url(),
  retrievedSection: z.string(),
  requirement: z.string(),
  excerpt: z.string().nullish(),
  verifiedAt: z.string().nullable(),
  method: z.string(),
  evidenceSha256: z.string().nullish(),
  effectiveDate: z.string().nullable().optional(),
  ruleIds: z.array(z.string()),
  limitations: z.string().nullish(),
  status: z.enum(["source-verified", "partially-verified", "unreadable", "contradicted"])
}).passthrough();

export type VerificationRecord = z.infer<typeof verificationRecordSchema>;

export async function loadVerification(path: string): Promise<VerificationRecord[]> {
  const text = await readFile(path, "utf8").catch(() => undefined);
  return text === undefined ? [] : z.array(verificationRecordSchema).parse(JSON.parse(text));
}

export interface VerificationSummary {
  records: number;
  byStatus: Record<string, number>;
  rulesTotal: number;
  rulesFullyVerified: number;
  rulesPartial: number;
  rulesUnverified: string[];
  humanReviewed: number;
  note: string;
}

export function summarizeVerification(records: readonly VerificationRecord[], storeRuleIds: readonly string[], humanReviewedSources: ReadonlySet<string>): VerificationSummary {
  const byStatus: Record<string, number> = {};
  for (const r of records) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
  const best = new Map<string, "full" | "partial">();
  for (const r of records) {
    for (const id of r.ruleIds) {
      if (r.status === "source-verified") best.set(id, "full");
      else if (r.status === "partially-verified" && !best.has(id)) best.set(id, "partial");
    }
  }
  const rulesFully = storeRuleIds.filter((id) => best.get(id) === "full").length;
  const rulesPartial = storeRuleIds.filter((id) => best.get(id) === "partial").length;
  return {
    records: records.length,
    byStatus,
    rulesTotal: storeRuleIds.length,
    rulesFullyVerified: rulesFully,
    rulesPartial,
    rulesUnverified: storeRuleIds.filter((id) => !best.has(id)),
    humanReviewed: records.filter((r) => humanReviewedSources.has(r.sourceId)).length,
    note: "source-verified means an automated HTTP retrieval of the official page matched the recorded excerpt; it is NOT human review. Account-specific console state is never verified automatically."
  };
}

const namedEntities: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "-", mdash: "-", hellip: "..." };

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, name: string) => namedEntities[name.toLowerCase()] ?? m);
}

export function normalizeForMatch(s: string): string {
  return s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").toLowerCase();
}

function visibleText(html: string): string {
  return normalizeForMatch(decodeEntities(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")));
}

export interface RecheckResult {
  sourceId: string;
  url: string;
  outcome: "excerpt-found" | "excerpt-missing" | "fetch-failed" | "blocked-host" | "no-excerpt";
  sha256?: string;
}

export function retrievalUrl(record: VerificationRecord): string {
  if (record.method === "apple-docs-json") {
    const u = new URL(record.url);
    if (u.hostname === "developer.apple.com" && u.pathname.startsWith("/documentation/")) return `https://developer.apple.com/tutorials/data${u.pathname}.json`;
  }
  return record.url;
}

export async function recheckRecord(record: VerificationRecord, fetcher: Fetcher): Promise<RecheckResult> {
  const base = { sourceId: record.sourceId, url: record.url };
  if (!allowedHosts.has(new URL(record.url).hostname)) return { ...base, outcome: "blocked-host" };
  if (!record.excerpt) return { ...base, outcome: "no-excerpt" };
  const needle = normalizeForMatch(record.excerpt).replace(/[\s.…"]+$/g, "").slice(0, 60);
  let last: RecheckResult = { ...base, outcome: "fetch-failed" };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) await new Promise((done) => setTimeout(done, 1500 * attempt));
    try {
      const { status, body } = await fetcher(retrievalUrl(record));
      if (status < 200 || status >= 300) {
        last = { ...base, outcome: "fetch-failed" };
        continue;
      }
      const raw = new TextDecoder().decode(body);
      const text = record.method === "apple-docs-json" ? normalizeForMatch(raw.replace(/\\\//g, "/")) : visibleText(raw);
      last = { ...base, outcome: text.includes(needle) ? "excerpt-found" : "excerpt-missing", sha256: createHash("sha256").update(text).digest("hex") };
      if (last.outcome === "excerpt-found") return last;
    } catch {
      last = { ...base, outcome: "fetch-failed" };
    }
  }
  return last;
}
