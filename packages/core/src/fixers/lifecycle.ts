import type { Fixer } from "../remediation.js";
import { bodyOf, depthWithin, indentOf, lineAt, lineStart, parseDart, singleStateClass } from "./dart-util.js";

function releaseFixer(ruleId: string, method: "dispose" | "cancel"): Fixer {
  return {
    ruleId,
    async propose(finding, read) {
      const file = finding.location?.file;
      const line = finding.location?.line;
      const name = /"(_\w+)"/.exec(finding.observed)?.[1];
      if (!file || !line || !name || !file.endsWith(".dart")) return undefined;
      const src = parseDart(await read(file));
      const state = src && singleStateClass(src);
      if (!src || !state) return undefined;
      const assign = new RegExp(`\\b${name}\\s*=[^=]`, "g");
      const body = src.code.slice(state.open, state.close);
      const assignments = [...body.matchAll(assign)];
      if (assignments.length !== 1) return undefined;
      const at = state.open + (assignments[0]?.index ?? 0);
      if (lineAt(src, at) !== line) return undefined;
      const depth = depthWithin(src.code, state.open, at);
      const declaration = new RegExp(`^\\s*(late\\s+)?(final\\s+)?(?:([\\w<>,.]+\\??)\\s+)?${name}\\s*(?:;|=)`);
      const isDecl = (m: RegExpExecArray | null): m is RegExpExecArray => m !== null && Boolean(m[1] || m[2] || m[3]);
      let nullable = false;
      if (depth === 1) {
        const m = declaration.exec(src.lines[line - 1] ?? "");
        if (!isDecl(m)) return undefined;
        nullable = (m[3] ?? "").endsWith("?");
      } else {
        const init = bodyOf(src, /\bvoid\s+initState\s*\(\s*\)\s*\{/g, state);
        if (!init || at < init.open || at > init.close || depthWithin(src.code, init.open, at) !== 1) return undefined;
        const decls = src.lines.flatMap((text, i) => {
          const start = lineStart(src, i + 1);
          const m = declaration.exec(text);
          return isDecl(m) && start > state.open && start < state.close && depthWithin(src.code, state.open, start) === 1 ? [m] : [];
        });
        const only = decls[0];
        if (decls.length !== 1 || !only) return undefined;
        nullable = (only[3] ?? "").endsWith("?");
        if (!nullable && !(only[1] && !only[2])) return undefined;
      }
      const dispose = bodyOf(src, /\bvoid\s+dispose\s*\(\s*\)\s*\{/g, state);
      if (!dispose) return undefined;
      const supers = src.lines.flatMap((text, i) => {
        const start = lineStart(src, i + 1);
        return start > dispose.open && start < dispose.close && text.trim() === "super.dispose();" ? [i + 1] : [];
      });
      const superLine = supers[0];
      if (supers.length !== 1 || superLine === undefined) return undefined;
      const statement = `${name}${nullable ? "?" : ""}.${method}();`;
      const indent = indentOf(src.lines[superLine - 1] ?? "");
      return {
        fingerprint: finding.fingerprint,
        ruleId: finding.ruleId,
        file,
        edits: [{ line: superLine, oldText: "super.dispose();", newText: `${statement}\n${indent}super.dispose();` }]
      };
    }
  };
}

export const controllerDisposeFixer = releaseFixer("MEM-LCY-001", "dispose");
export const subscriptionCancelFixer = releaseFixer("MEM-LCY-002", "cancel");
export const timerCancelFixer = releaseFixer("MEM-LCY-003", "cancel");
