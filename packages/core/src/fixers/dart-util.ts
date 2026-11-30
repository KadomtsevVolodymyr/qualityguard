import { blankComments, closingIndex, lineOf } from "../validators/mobile-util.js";

export interface DartSource {
  raw: string;
  code: string;
  lines: string[];
}

export function parseDart(raw: string): DartSource | undefined {
  if (/'''|"""/.test(raw)) return undefined;
  const clean = blankComments(raw);
  let code = "";
  let i = 0;
  while (i < clean.length) {
    const ch = clean[i] ?? "";
    if (ch === "'" || ch === '"') {
      code += ch;
      i += 1;
      while (i < clean.length && clean[i] !== ch && clean[i] !== "\n") {
        const width = clean[i] === "\\" ? 2 : 1;
        code += " ".repeat(Math.min(width, clean.length - i));
        i += width;
      }
      if (i < clean.length && clean[i] === ch) {
        code += ch;
        i += 1;
      }
      continue;
    }
    code += ch;
    i += 1;
  }
  if (code.length !== raw.length) return undefined;
  return { raw, code, lines: raw.split("\n") };
}

export interface StateClass {
  open: number;
  close: number;
}

export function singleStateClass(src: DartSource): StateClass | undefined {
  const matches = [...src.code.matchAll(/\bclass\s+\w+\s+extends\s+(?:Consumer)?State\s*<[^{;]*\{/g)];
  if (matches.length !== 1) return undefined;
  const match = matches[0];
  if (!match) return undefined;
  const open = (match.index ?? 0) + match[0].length - 1;
  const close = closingIndex(src.code, open);
  return close < 0 ? undefined : { open, close };
}

export function depthWithin(code: string, from: number, to: number): number {
  let depth = 0;
  for (let i = from; i < to; i += 1) {
    if (code[i] === "{") depth += 1;
    else if (code[i] === "}") depth -= 1;
  }
  return depth;
}

export function lineStart(src: DartSource, line: number): number {
  let index = 0;
  for (let i = 0; i < line - 1; i += 1) index += (src.lines[i]?.length ?? 0) + 1;
  return index;
}

export function lineAt(src: DartSource, index: number): number {
  return lineOf(src.raw, index);
}

export function indentOf(line: string): string {
  return /^\s*/.exec(line)?.[0] ?? "";
}

export function bodyOf(src: DartSource, pattern: RegExp, within: StateClass): { open: number; close: number } | undefined {
  const found = [...src.code.slice(within.open, within.close).matchAll(pattern)];
  if (found.length !== 1) return undefined;
  const match = found[0];
  if (!match) return undefined;
  const open = within.open + (match.index ?? 0) + match[0].length - 1;
  if (depthWithin(src.code, within.open, open) !== 1) return undefined;
  const close = closingIndex(src.code, open);
  return close < 0 ? undefined : { open, close };
}
