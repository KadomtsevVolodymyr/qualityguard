import type { ValidatorHit } from "./types.js";

type Confidence = ValidatorHit["confidence"];

const quoteChars = new Set(["'", '"', "`"]);

export function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

export function hitAt(file: string, text: string, index: number, observed: string, label: string, confidence: Confidence): ValidatorHit {
  const line = lineOf(text, index);
  return { location: { file, line }, observed, evidence: `${label} at ${file}:${line}`, confidence };
}

export function hitOnLine(file: string, line: number, observed: string, label: string, confidence: Confidence): ValidatorHit {
  return { location: { file, line }, observed, evidence: `${label} at ${file}:${line}`, confidence };
}

function skipString(text: string, index: number): number {
  const quote = text[index];
  for (let i = index + 1; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "\\") i += 1;
    else if (ch === quote) return i;
    else if (ch === "\n" && quote !== "`") return i;
  }
  return text.length - 1;
}

function pushArgument(args: string[], raw: string): void {
  const trimmed = raw.trim();
  if (trimmed.length > 0) args.push(trimmed);
}

export function splitCallArguments(text: string, openIndex: number): string[] | undefined {
  const args: string[] = [];
  let depth = 0;
  let start = openIndex + 1;
  for (let i = openIndex + 1; i < text.length; i += 1) {
    const ch = text[i] ?? "";
    if (quoteChars.has(ch)) {
      i = skipString(text, i);
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") {
      if (depth === 0) {
        if (ch !== ")") return undefined;
        pushArgument(args, text.slice(start, i));
        return args;
      }
      depth -= 1;
    } else if (ch === "," && depth === 0) {
      pushArgument(args, text.slice(start, i));
      start = i + 1;
    }
  }
  return undefined;
}

export function matchBracket(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i += 1) {
    const ch = text[i] ?? "";
    if (quoteChars.has(ch)) {
      i = skipString(text, i);
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function enclosingBlock(text: string, index: number): string | undefined {
  let depth = 0;
  for (let i = index - 1; i >= 0; i -= 1) {
    const ch = text[i];
    if (ch === "}") depth += 1;
    else if (ch === "{") {
      if (depth === 0) {
        const end = matchBracket(text, i);
        return end < 0 ? undefined : text.slice(i, end + 1);
      }
      depth -= 1;
    }
  }
  return undefined;
}

export function isLiteral(expression: string): boolean {
  const value = expression.trim().replace(/[;,]$/, "");
  return (
    /^(['"])(?:(?!\1)[^\\\n]|\\.)*\1$/.test(value) ||
    /^`[^`$]*`$/.test(value) ||
    /^-?\d+(\.\d+)?$/.test(value) ||
    /^(true|false|null|undefined)$/.test(value)
  );
}

const requestValue = /\b(?:req|request|event|ctx)\.(?:body|query|params|headers|cookies|args|form|json|values|queryStringParameters|pathParameters)\b/;

export function referencesRequest(expression: string): boolean {
  return requestValue.test(expression);
}

const sanitizerCall = /\b(?:DOMPurify\.sanitize|sanitize\w*|purify\w*|escape\w*|xss)\s*\(/i;

export function isSanitized(expression: string, fileText: string): boolean {
  if (sanitizerCall.test(expression)) return true;
  const identifier = expression.trim();
  if (!/^[A-Za-z_$][\w$]*$/.test(identifier)) return false;
  const escaped = identifier.replace(/\$/g, "\\$");
  return new RegExp(`\\b${escaped}\\s*=\\s*[^\\n;]*(?:sanitize|purify|escape)`, "i").test(fileText);
}
