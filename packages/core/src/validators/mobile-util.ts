import type { ProjectManifest } from "../discovery.js";
import type { ValidatorContext } from "./types.js";

export function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

export function closingIndex(text: string, open: number): number {
  const opener = text[open];
  const closer = opener === "(" ? ")" : "}";
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === opener) depth += 1;
    else if (ch === closer) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function blankComments(text: string): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i] ?? "";
    const next = text[i + 1];
    if (ch === "'" || ch === '"') {
      const start = i;
      i += 1;
      while (i < text.length && text[i] !== ch && text[i] !== "\n") i += text[i] === "\\" ? 2 : 1;
      i += 1;
      out += text.slice(start, Math.min(i, text.length));
      continue;
    }
    if (ch === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") {
        out += " ";
        i += 1;
      }
      continue;
    }
    if (ch === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end === -1 ? text.length : end + 2;
      out += text.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

export function blankXmlComments(text: string): string {
  return text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, " "));
}

export async function readOptional(context: ValidatorContext, file: string): Promise<string | undefined> {
  try {
    const text = await context.readFile(file);
    return text.length > 0 ? text : undefined;
  } catch {
    return undefined;
  }
}

export interface XmlElement {
  name: string;
  attrs: string;
  index: number;
  line: number;
  body: string;
}

export function xmlElements(text: string, names: readonly string[]): XmlElement[] {
  const pattern = new RegExp(`<(${names.join("|")})(?=[\\s/>])([^>]*)>`, "g");
  return [...text.matchAll(pattern)].map((match) => {
    const name = match[1] ?? "";
    const attrs = match[2] ?? "";
    const index = match.index ?? 0;
    const close = attrs.trimEnd().endsWith("/") ? -1 : text.indexOf(`</${name}>`, index);
    const body = close === -1 ? "" : text.slice(index, close);
    return { name, attrs, index, line: lineOf(text, index), body };
  });
}

export function attributeValue(attrs: string, name: string): string | undefined {
  return new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]*)"`).exec(attrs)?.[1];
}

export function plistBoolean(text: string, key: string): { value: string; index: number } | undefined {
  const match = new RegExp(`<key>\\s*${key}\\s*</key>\\s*<(true|false)\\s*/>`).exec(text);
  return match ? { value: match[1] ?? "", index: match.index } : undefined;
}

export function plistString(text: string, key: string): { value: string; index: number } | undefined {
  const match = new RegExp(`<key>\\s*${key}\\s*</key>\\s*<string>([^<]*)</string>`).exec(text);
  return match ? { value: match[1] ?? "", index: match.index } : undefined;
}

export function isDebugOrProfilePath(file: string): boolean {
  return /(^|\/)(debug|profile|test)\//.test(file);
}

export function androidMainManifests(manifest: ProjectManifest): string[] {
  return manifest.sourceFiles.filter((f) => f.endsWith("AndroidManifest.xml") && !isDebugOrProfilePath(f));
}

export function iosInfoPlists(manifest: ProjectManifest): string[] {
  return manifest.sourceFiles.filter((f) => /(^|\/)Info\.plist$/.test(f) && !/(^|\/)macos\//i.test(f));
}

export function dartFiles(manifest: ProjectManifest): string[] {
  return manifest.sourceFiles.filter((f) => f.endsWith(".dart") && !/(^|\/)test\//.test(f));
}

export function hasDetection(manifest: ProjectManifest, ...technologies: string[]): boolean {
  return manifest.detections.some((d) => technologies.includes(d.technology));
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
