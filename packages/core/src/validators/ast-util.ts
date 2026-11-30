import ts from "typescript";
import type { ValidatorContext, ValidatorHit } from "./types.js";
import { filesWhere, isTestPath, readText } from "./server-files.js";

export interface ParsedFile {
  file: string;
  source: ts.SourceFile;
}

const scriptFile = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const maxSourceBytes = 512 * 1024;
const cache = new WeakMap<ValidatorContext["manifest"], Map<string, Promise<ParsedFile | undefined>>>();

export const isScriptPath = (rel: string): boolean => scriptFile.test(rel) && !rel.endsWith(".d.ts") && !isTestPath(rel);
export const isJsxPath = (rel: string): boolean => /\.[jt]sx$/.test(rel);

function scriptKind(file: string): ts.ScriptKind {
  if (file.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (file.endsWith(".jsx")) return ts.ScriptKind.JSX;
  if (/\.[cm]?ts$/.test(file)) return ts.ScriptKind.TS;
  return ts.ScriptKind.JSX;
}

export function parseFile(context: ValidatorContext, file: string): Promise<ParsedFile | undefined> {
  let perManifest = cache.get(context.manifest);
  if (!perManifest) {
    perManifest = new Map();
    cache.set(context.manifest, perManifest);
  }
  const existing = perManifest.get(file);
  if (existing) return existing;
  const pending = readText(context, file).then((text) => {
    if (text.length === 0 || text.length > maxSourceBytes) return undefined;
    return { file, source: ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, scriptKind(file)) };
  });
  perManifest.set(file, pending);
  return pending;
}

export async function parsedFiles(context: ValidatorContext, accept: (rel: string) => boolean = () => true): Promise<ParsedFile[]> {
  const files = await filesWhere(context, (rel) => isScriptPath(rel) && accept(rel));
  const parsed = await Promise.all(files.map((file) => parseFile(context, file)));
  return parsed.filter((entry): entry is ParsedFile => entry !== undefined);
}

export function walk(node: ts.Node, visit: (node: ts.Node) => boolean | void): void {
  if (visit(node) === false) return;
  ts.forEachChild(node, (child) => walk(child, visit));
}

export function lineOfNode(source: ts.SourceFile, node: ts.Node): number {
  return source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
}

export function hit(parsed: ParsedFile, node: ts.Node, observed: string, label: string, confidence: ValidatorHit["confidence"]): ValidatorHit {
  const line = lineOfNode(parsed.source, node);
  return { location: { file: parsed.file, line }, observed, evidence: `${label} at ${parsed.file}:${line}`, confidence };
}

export function unwrap(expression: ts.Expression): ts.Expression {
  let current = expression;
  while (ts.isParenthesizedExpression(current) || ts.isAsExpression(current) || ts.isNonNullExpression(current) || ts.isAwaitExpression(current) || ts.isTypeAssertionExpression(current) || ts.isSatisfiesExpression(current)) {
    current = current.expression;
  }
  return current;
}

export function dottedName(expression: ts.Expression): string | undefined {
  const node = unwrap(expression);
  if (ts.isIdentifier(node)) return node.text;
  if (node.kind === ts.SyntaxKind.ThisKeyword) return "this";
  if (ts.isPropertyAccessExpression(node)) {
    const head = dottedName(node.expression);
    return head === undefined ? undefined : `${head}.${node.name.text}`;
  }
  return undefined;
}

export function rootIdentifier(expression: ts.Expression): string | undefined {
  let node = unwrap(expression);
  for (;;) {
    if (ts.isIdentifier(node)) return node.text;
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) node = unwrap(node.expression);
    else if (ts.isCallExpression(node)) node = unwrap(node.expression);
    else return undefined;
  }
}

export function stringValue(expression: ts.Expression | undefined): string | undefined {
  if (!expression) return undefined;
  const node = unwrap(expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return undefined;
}

export interface ObjectShape {
  names: Set<string>;
  values: Map<string, ts.Expression>;
  opaque: boolean;
}

export function objectShape(expression: ts.Expression | undefined): ObjectShape | undefined {
  if (!expression) return undefined;
  const node = unwrap(expression);
  if (!ts.isObjectLiteralExpression(node)) return undefined;
  const shape: ObjectShape = { names: new Set(), values: new Map(), opaque: false };
  for (const property of node.properties) {
    if (ts.isSpreadAssignment(property)) {
      shape.opaque = true;
      continue;
    }
    const name = property.name;
    if (!name) continue;
    if (ts.isComputedPropertyName(name)) {
      shape.opaque = true;
      continue;
    }
    const text = ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) ? name.text : undefined;
    if (text === undefined) {
      shape.opaque = true;
      continue;
    }
    shape.names.add(text);
    if (ts.isPropertyAssignment(property)) shape.values.set(text, property.initializer);
    else if (ts.isShorthandPropertyAssignment(property)) shape.values.set(text, property.name);
  }
  return shape;
}

export function importsModule(source: ts.SourceFile, pattern: RegExp): boolean {
  let found = false;
  walk(source, (node) => {
    if (found) return false;
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && pattern.test(node.moduleSpecifier.text)) found = true;
    else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "require") {
      const first = node.arguments[0];
      if (first && ts.isStringLiteral(first) && pattern.test(first.text)) found = true;
    }
    return !found;
  });
  return found;
}

export function declaresName(source: ts.SourceFile, name: string): boolean {
  let found = false;
  walk(source, (node) => {
    if (found) return false;
    if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && node.name?.text === name) found = true;
    else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) found = true;
    else if (ts.isImportSpecifier(node) && node.name.text === name) found = true;
    else if (ts.isImportClause(node) && node.name?.text === name) found = true;
    else if (ts.isParameter(node) && ts.isIdentifier(node.name) && node.name.text === name) found = true;
    return !found;
  });
  return found;
}

export function isFunctionLike(node: ts.Node): node is ts.FunctionLikeDeclaration {
  return ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node) || ts.isMethodDeclaration(node) || ts.isConstructorDeclaration(node) || ts.isGetAccessorDeclaration(node) || ts.isSetAccessorDeclaration(node);
}

export function walkWithinFunction(root: ts.Node, visit: (node: ts.Node) => void): void {
  const step = (node: ts.Node): void => {
    visit(node);
    ts.forEachChild(node, (child) => {
      if (!isFunctionLike(child)) step(child);
    });
  };
  ts.forEachChild(root, (child) => {
    if (!isFunctionLike(child)) step(child);
  });
}

export function ancestors(node: ts.Node): ts.Node[] {
  const out: ts.Node[] = [];
  for (let current = node.parent; current; current = current.parent) out.push(current);
  return out;
}

export function hasComment(source: ts.SourceFile, block: ts.Block): boolean {
  const inner = source.text.slice(block.getStart(source) + 1, block.getEnd() - 1);
  return inner.trim().length > 0;
}
