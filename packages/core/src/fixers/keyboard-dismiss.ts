import { closingIndex } from "../validators/mobile-util.js";
import type { Fixer } from "../remediation.js";
import { lineAt, parseDart } from "./dart-util.js";

const scrollable = /\b(SingleChildScrollView|ListView(?:\.builder|\.separated)?)\(/g;
const field = /\b(?:TextField|TextFormField|CupertinoTextField)\s*\(/;

export const keyboardDismissFixer: Fixer = {
  ruleId: "UX-INP-001",
  async propose(finding, read) {
    const file = finding.location?.file;
    const line = finding.location?.line;
    if (!file || !line || !file.endsWith(".dart")) return undefined;
    const src = parseDart(await read(file));
    if (!src || /keyboardDismissBehavior|unfocus\s*\(/.test(src.code)) return undefined;
    const fieldAt = field.exec(src.code);
    if (!fieldAt || lineAt(src, fieldAt.index) !== line) return undefined;
    const containing = [...src.code.matchAll(scrollable)].filter((m) => {
      const open = (m.index ?? 0) + m[0].length - 1;
      const close = closingIndex(src.code, open);
      return open < fieldAt.index && close > fieldAt.index;
    });
    const only = containing[0];
    if (containing.length !== 1 || !only) return undefined;
    const open = (only.index ?? 0) + only[0].length - 1;
    const atEol = (src.code[open + 1] ?? "\n") === "\n";
    return {
      fingerprint: finding.fingerprint,
      ruleId: finding.ruleId,
      file,
      edits: [{ line: lineAt(src, open), oldText: only[0], newText: `${only[0]}keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,${atEol ? "" : " "}` }]
    };
  }
};
