import { z } from "zod";

export const expectedSchema = z.object({
  app: z.string().optional(),
  seeded: z.array(z.object({ ruleId: z.string(), file: z.string(), line: z.number().optional(), quote: z.string().optional(), why: z.string().optional() }).passthrough()).default([]),
  nearMisses: z.array(z.object({ ruleId: z.string(), file: z.string(), line: z.number().optional(), why: z.string().optional() }).passthrough()).default([]),
  confirmedUnseeded: z.array(z.object({ ruleId: z.string(), file: z.string(), line: z.number().optional(), why: z.string().optional() }).passthrough()).default([]),
  questionable: z.array(z.object({ ruleId: z.string(), file: z.string(), line: z.number().optional(), why: z.string().optional() }).passthrough()).default([]),
  notApplicable: z.array(z.string()).default([]),
  manualRequired: z.array(z.string()).default([])
}).passthrough();

export type Expected = z.infer<typeof expectedSchema>;

export interface EvalFinding {
  ruleId: string;
  file?: string;
  line?: number;
  state?: string;
}

export interface EvalScore {
  seeded: number;
  reported: number;
  truePositives: number;
  falsePositives: number;
  validUnseeded: number;
  questionableReported: number;
  strictPrecision: number | null;
  nearMissFalsePositives: number;
  notApplicableFalsePositives: number;
  falseNegatives: number;
  precision: number | null;
  recall: number | null;
  missed: Array<{ ruleId: string; file: string; line?: number | undefined }>;
  unexpected: Array<{ ruleId: string; file?: string | undefined; line?: number | undefined; kind: "near-miss" | "not-applicable" | "unexpected" | "valid-unseeded" | "questionable" }>;
  note: string;
}

const LINE_TOLERANCE = 4;
const sameFile = (a?: string, b?: string) => a !== undefined && b !== undefined && a.replace(/^\.\//, "") === b.replace(/^\.\//, "");
const near = (a?: number, b?: number) => a === undefined || b === undefined || Math.abs(a - b) <= LINE_TOLERANCE;

export function scoreFindings(expected: Expected, reported: readonly EvalFinding[]): EvalScore {
  const fails = reported.filter((f) => !f.state || f.state === "FAIL");
  const claimed = new Set<number>();
  const matchedSeed = new Set<number>();
  expected.seeded.forEach((s, si) => {
    const idx = fails.findIndex((f, i) => !claimed.has(i) && f.ruleId === s.ruleId && sameFile(f.file, s.file) && near(f.line, s.line));
    if (idx >= 0) {
      claimed.add(idx);
      matchedSeed.add(si);
    }
  });
  expected.seeded.forEach((s, si) => {
    if (matchedSeed.has(si)) return;
    const idx = fails.findIndex((f, i) => !claimed.has(i) && f.ruleId === s.ruleId && sameFile(f.file, s.file));
    if (idx >= 0) {
      claimed.add(idx);
      matchedSeed.add(si);
    }
  });
  const unexpected: EvalScore["unexpected"] = [];
  let nearMissFp = 0;
  let naFp = 0;
  let validUnseeded = 0;
  let questionableReported = 0;
  fails.forEach((f, i) => {
    if (claimed.has(i)) return;
    const listed = (items: ReadonlyArray<{ ruleId: string; file: string; line?: number | undefined }>) => items.some((n) => n.ruleId === f.ruleId && sameFile(f.file, n.file) && near(f.line, n.line));
    if (listed(expected.confirmedUnseeded)) {
      validUnseeded += 1;
      unexpected.push({ ruleId: f.ruleId, file: f.file, line: f.line, kind: "valid-unseeded" });
      return;
    }
    if (listed(expected.questionable)) {
      questionableReported += 1;
      unexpected.push({ ruleId: f.ruleId, file: f.file, line: f.line, kind: "questionable" });
      return;
    }
    const isNear = expected.nearMisses.some((n) => n.ruleId === f.ruleId && sameFile(f.file, n.file) && near(f.line, n.line));
    const isNa = expected.notApplicable.includes(f.ruleId);
    if (isNear) nearMissFp += 1;
    else if (isNa) naFp += 1;
    unexpected.push({ ruleId: f.ruleId, file: f.file, line: f.line, kind: isNear ? "near-miss" : isNa ? "not-applicable" : "unexpected" });
  });
  const tp = matchedSeed.size;
  const fp = unexpected.filter((u) => u.kind !== "valid-unseeded" && u.kind !== "questionable").length;
  const fn = expected.seeded.length - tp;
  return {
    seeded: expected.seeded.length,
    reported: fails.length,
    truePositives: tp,
    falsePositives: fp,
    validUnseeded,
    questionableReported,
    strictPrecision: tp + validUnseeded + questionableReported + fp === 0 ? null : Math.round((tp / (tp + validUnseeded + questionableReported + fp)) * 1000) / 1000,
    nearMissFalsePositives: nearMissFp,
    notApplicableFalsePositives: naFp,
    falseNegatives: fn,
    precision: tp + validUnseeded + fp === 0 ? null : Math.round(((tp + validUnseeded) / (tp + validUnseeded + fp)) * 1000) / 1000,
    recall: expected.seeded.length === 0 ? null : Math.round((tp / expected.seeded.length) * 1000) / 1000,
    missed: expected.seeded.filter((_, i) => !matchedSeed.has(i)).map((s) => ({ ruleId: s.ruleId, file: s.file, line: s.line })),
    unexpected,
    note: "A finding matches a seeded defect when rule and file agree and the line is within 4 lines (first pass) or, failing that, any line of the same rule and file. Findings matching independently confirmed unseeded defects count as correct; findings matching questionable entries count as neither correct nor false; every other unexpected finding is a false positive. strictPrecision counts everything outside the seeded list as not correct."
  };
}
