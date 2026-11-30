import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import type { Finding } from "./finding.js";
import { remediationRisks, type Rule } from "./rule-schema.js";
import { isTestArtifact } from "./test-inventory.js";

export interface LineEdit {
  line: number;
  oldText: string;
  newText: string;
}

export interface FixProposal {
  fingerprint: string;
  ruleId: string;
  file: string;
  edits: LineEdit[];
}

export interface Fixer {
  ruleId: string;
  propose(finding: Finding, read: (file: string) => Promise<string>): Promise<FixProposal | undefined>;
}

export interface PlanOptions {
  maxRisk: (typeof remediationRisks)[number];
  ruleIds?: readonly string[];
  fingerprints?: readonly string[];
  maxFiles?: number;
  approved?: boolean;
}

export interface PlanItem {
  finding: Finding;
  decision: "propose" | "advice-only" | "needs-approval" | "above-risk-limit" | "no-fixer" | "excluded";
  reason: string;
  proposal?: FixProposal;
}

const riskIndex = (r: string) => remediationRisks.indexOf(r as (typeof remediationRisks)[number]);

export async function planRemediation(findings: readonly Finding[], rules: readonly Rule[], fixers: readonly Fixer[], read: (file: string) => Promise<string>, options: PlanOptions): Promise<PlanItem[]> {
  const byId = new Map(rules.map((r) => [r.id, r]));
  const items: PlanItem[] = [];
  const files = new Set<string>();
  for (const finding of findings.filter((f) => f.state === "FAIL" && !f.exception)) {
    const rule = byId.get(finding.ruleId);
    if (!rule) continue;
    if (options.ruleIds && !options.ruleIds.includes(rule.id)) {
      items.push({ finding, decision: "excluded", reason: "rule not selected" });
      continue;
    }
    if (options.fingerprints && !options.fingerprints.includes(finding.fingerprint)) {
      items.push({ finding, decision: "excluded", reason: "finding not selected" });
      continue;
    }
    if (rule.autofix === "none") {
      items.push({ finding, decision: "advice-only", reason: "rule forbids automatic fixes" });
      continue;
    }
    if (riskIndex(rule.fixRisk) > riskIndex(options.maxRisk)) {
      items.push({ finding, decision: "above-risk-limit", reason: `fix risk ${rule.fixRisk} exceeds ${options.maxRisk}` });
      continue;
    }
    if (rule.remediation.requiresApproval && !options.approved) {
      items.push({ finding, decision: "needs-approval", reason: "rule requires explicit approval" });
      continue;
    }
    const fixer = fixers.find((f) => f.ruleId === rule.id);
    if (!fixer) {
      items.push({ finding, decision: "no-fixer", reason: "no deterministic fixer exists; apply the recommendation manually" });
      continue;
    }
    const proposal = await fixer.propose(finding, read);
    if (!proposal) {
      items.push({ finding, decision: "advice-only", reason: "fixer could not produce a safe change" });
      continue;
    }
    if (options.maxFiles !== undefined && !files.has(proposal.file) && files.size >= options.maxFiles) {
      items.push({ finding, decision: "excluded", reason: "changed-file limit reached" });
      continue;
    }
    if (isTestArtifact(proposal.file)) {
      items.push({ finding, decision: "excluded", reason: "test integrity policy: automated fixes never modify tests, goldens or snapshots" });
      continue;
    }
    files.add(proposal.file);
    items.push({ finding, decision: "propose", reason: "deterministic fix available", proposal });
  }
  return items;
}

export function applyEdits(text: string, edits: readonly LineEdit[]): string {
  const lines = text.split("\n");
  for (const edit of [...edits].sort((a, b) => b.line - a.line)) {
    const current = lines[edit.line - 1];
    if (current === undefined || !current.includes(edit.oldText)) throw new Error(`line ${edit.line} no longer contains the expected text`);
    lines[edit.line - 1] = current.replace(edit.oldText, edit.newText);
  }
  return lines.join("\n");
}

export function renderDiff(file: string, before: string, after: string): string {
  const a = before.split("\n");
  const b = after.split("\n");
  const out = [`--- a/${file}`, `+++ b/${file}`];
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) out.push(`@@ line ${i + 1} @@`, `-${a[i]}`, `+${b[i]}`);
  }
  return out.join("\n") + "\n";
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export interface ChangeRecord {
  id: string;
  createdAt: string;
  files: Array<{ file: string; beforeSha: string; afterSha: string; before: string }>;
}

function safePath(root: string, file: string): string {
  const full = resolve(root, file);
  if (full !== root && !full.startsWith(root + sep)) throw new Error(`path escapes project: ${file}`);
  return full;
}

export async function applyPlan(root: string, items: readonly PlanItem[], now: Date): Promise<ChangeRecord> {
  const proposals = items.flatMap((i) => (i.decision === "propose" && i.proposal ? [i.proposal] : []));
  const byFile = new Map<string, LineEdit[]>();
  for (const p of proposals) byFile.set(p.file, [...(byFile.get(p.file) ?? []), ...p.edits]);
  const prepared: Array<{ file: string; full: string; before: string; after: string }> = [];
  const realRoot = await realpath(root);
  for (const [file, edits] of byFile) {
    const full = safePath(root, file);
    const real = await realpath(full);
    if (real !== realRoot && !real.startsWith(realRoot + sep)) throw new Error(`symlink escapes project: ${file}`);
    const before = await readFile(full, "utf8");
    prepared.push({ file, full, before, after: applyEdits(before, edits) });
  }
  const record: ChangeRecord = { id: now.toISOString().replace(/[:.]/g, "-"), createdAt: now.toISOString(), files: prepared.map((p) => ({ file: p.file, beforeSha: sha(p.before), afterSha: sha(p.after), before: p.before })) };
  const dir = join(root, ".qualityguard", "changes");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${record.id}.json`), JSON.stringify(record, null, 2));
  for (const p of prepared) await writeFile(p.full, p.after);
  return record;
}

export async function rollback(root: string, recordFile: string): Promise<{ restored: string[]; skipped: string[] }> {
  const record = JSON.parse(await readFile(recordFile, "utf8")) as ChangeRecord;
  const restored: string[] = [];
  const skipped: string[] = [];
  for (const f of record.files) {
    const full = safePath(root, f.file);
    const current = await readFile(full, "utf8").catch(() => undefined);
    if (current !== undefined && sha(current) === f.afterSha) {
      await writeFile(full, f.before);
      restored.push(f.file);
    } else skipped.push(f.file);
  }
  return { restored, skipped };
}

export const flutterKeyboardTypeFixer: Fixer = {
  ruleId: "UX-INP-003",
  async propose(finding, read) {
    const line = finding.location?.line;
    const file = finding.location?.file;
    if (!file || !line) return undefined;
    const expected = /expected (emailAddress|phone)\)/.exec(finding.observed)?.[1];
    if (!expected) return undefined;
    const text = (await read(file)).split("\n")[line - 1];
    const match = text ? /\b(TextField|TextFormField|CupertinoTextField)\(/.exec(text) : null;
    if (!match) return undefined;
    return {
      fingerprint: finding.fingerprint,
      ruleId: finding.ruleId,
      file,
      edits: [{ line, oldText: match[0], newText: `${match[0]}keyboardType: TextInputType.${expected}, ` }]
    };
  }
};

export const baseFixers: readonly Fixer[] = [flutterKeyboardTypeFixer];
