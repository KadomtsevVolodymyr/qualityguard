import type { Fixer } from "../remediation.js";
import { depthWithin, lineStart, parseDart, singleStateClass } from "./dart-util.js";

export const mountedGuardFixer: Fixer = {
  ruleId: "MEM-LCY-005",
  async propose(finding, read) {
    const file = finding.location?.file;
    const line = finding.location?.line;
    if (!file || !line || !file.endsWith(".dart")) return undefined;
    const src = parseDart(await read(file));
    const state = src && singleStateClass(src);
    if (!src || !state) return undefined;
    const text = src.lines[line - 1] ?? "";
    if (!/^\s*setState\(/.test(text)) return undefined;
    const start = lineStart(src, line);
    if (start < state.open || start > state.close || depthWithin(src.code, state.open, start) < 2) return undefined;
    const previous = src.code.slice(0, start).trimEnd().slice(-1);
    if (previous !== ";" && previous !== "{" && previous !== "}") return undefined;
    return {
      fingerprint: finding.fingerprint,
      ruleId: finding.ruleId,
      file,
      edits: [{ line, oldText: "setState(", newText: "if (mounted) setState(" }]
    };
  }
};
