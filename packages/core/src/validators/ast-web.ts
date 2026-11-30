import ts from "typescript";
import type { StaticValidator, ValidatorHit } from "./types.js";
import { ancestors, dottedName, hit, objectShape, parsedFiles, stringValue, unwrap, walk, walkWithinFunction } from "./ast-util.js";

const effectHooks = new Set(["useEffect", "useLayoutEffect", "useInsertionEffect"]);

export const astEffectListenerCleanup: StaticValidator = {
  ruleId: "MEM-LCY-004",
  adapter: "web",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await parsedFiles(context)) {
      walk(parsed.source, (node) => {
        if (!ts.isCallExpression(node)) return;
        const hook = dottedName(node.expression)?.replace(/^React\./, "");
        if (!hook || !effectHooks.has(hook)) return;
        const callback = node.arguments[0] ? unwrap(node.arguments[0]) : undefined;
        if (!callback || (!ts.isArrowFunction(callback) && !ts.isFunctionExpression(callback))) return;
        const listeners: ts.CallExpression[] = [];
        let returnsValue = false;
        if (ts.isBlock(callback.body)) {
          walkWithinFunction(callback.body, (child) => {
            if (ts.isReturnStatement(child) && child.expression) returnsValue = true;
            if (ts.isCallExpression(child)) {
              const callee = unwrap(child.expression);
              if (ts.isPropertyAccessExpression(callee) && callee.name.text === "addEventListener") listeners.push(child);
            }
          });
        } else {
          return;
        }
        if (returnsValue) return;
        for (const listener of listeners) {
          const options = objectShape(listener.arguments[2]);
          if (options && (options.names.has("signal") || options.names.has("once"))) continue;
          if (listener.arguments.length < 2) continue;
          hits.push(hit(parsed, listener, "addEventListener inside an effect has no cleanup function removing the listener.", "addEventListener in effect without cleanup", "high"));
        }
      });
    }
    return hits;
  }
};

const storageObjects = new Set(["localStorage", "sessionStorage", "window.localStorage", "window.sessionStorage"]);
const tokenKeyInsensitive = /(?:^|[^a-z])(?:token|jwt|refresh|bearer|credential|secret|password)(?:[^a-z]|$)|(?:access|refresh|id|auth|session|api)_?(?:token|key)|sessionid/i;
const tokenKeyCamel = /[a-z](?:Token|Jwt|Secret|Password)(?:$|[^a-z])/;
const nonSensitiveKey = /csrf|xsrf/i;

function tokenKey(key: string): boolean {
  return !nonSensitiveKey.test(key) && (tokenKeyInsensitive.test(key) || tokenKeyCamel.test(key));
}

function topLevelStrings(source: ts.SourceFile): Map<string, string> {
  const values = new Map<string, string>();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
    for (const declaration of statement.declarationList.declarations) {
      const value = stringValue(declaration.initializer);
      if (ts.isIdentifier(declaration.name) && value !== undefined) values.set(declaration.name.text, value);
    }
  }
  return values;
}

export const astWebStorageTokens: StaticValidator = {
  ruleId: "SEC-STO-006",
  adapter: "web",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await parsedFiles(context)) {
      const constants = topLevelStrings(parsed.source);
      const resolve = (expression: ts.Expression | undefined): string | undefined => {
        const literal = stringValue(expression);
        if (literal !== undefined) return literal;
        const node = expression ? unwrap(expression) : undefined;
        return node && ts.isIdentifier(node) ? constants.get(node.text) : undefined;
      };
      walk(parsed.source, (node) => {
        if (ts.isCallExpression(node)) {
          const callee = unwrap(node.expression);
          if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== "setItem") return;
          const target = dottedName(callee.expression);
          if (!target || !storageObjects.has(target)) return;
          const key = resolve(node.arguments[0]);
          if (key === undefined || !tokenKey(key)) return;
          hits.push(hit(parsed, node, `Web storage key "${key}" holds a token or credential readable by any script.`, `${target}.setItem("${key}")`, "high"));
          return;
        }
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
          const left = unwrap(node.left);
          let storage: string | undefined;
          let key: string | undefined;
          if (ts.isPropertyAccessExpression(left)) {
            storage = dottedName(left.expression);
            key = left.name.text;
          } else if (ts.isElementAccessExpression(left)) {
            storage = dottedName(left.expression);
            key = resolve(left.argumentExpression);
          }
          if (!storage || !storageObjects.has(storage) || key === undefined || !tokenKey(key)) return;
          hits.push(hit(parsed, node, `Web storage key "${key}" holds a token or credential readable by any script.`, `${storage}.${key} assignment`, "high"));
        }
      });
    }
    return hits;
  }
};

function tagName(element: ts.JsxOpeningLikeElement): string {
  return element.tagName.getText();
}

function attributes(element: ts.JsxOpeningLikeElement): { names: Map<string, ts.JsxAttribute>; spread: boolean } {
  const names = new Map<string, ts.JsxAttribute>();
  let spread = false;
  for (const attribute of element.attributes.properties) {
    if (ts.isJsxSpreadAttribute(attribute)) spread = true;
    else names.set(attribute.name.getText(), attribute);
  }
  return { names, spread };
}

function literalAttribute(attribute: ts.JsxAttribute | undefined): string | undefined {
  const initializer = attribute?.initializer;
  if (!initializer) return undefined;
  if (ts.isStringLiteral(initializer)) return initializer.text;
  if (ts.isJsxExpression(initializer)) return stringValue(initializer.expression);
  return undefined;
}

function opening(node: ts.Node): ts.JsxOpeningLikeElement | undefined {
  if (ts.isJsxSelfClosingElement(node)) return node;
  if (ts.isJsxElement(node)) return node.openingElement;
  return undefined;
}

const hiddenInputTypes = new Set(["hidden", "submit", "button", "reset", "image"]);
const labelingWrapper = /label|field|control|group|formitem|textfield|formgroup/i;

export const astInputWithoutLabel: StaticValidator = {
  ruleId: "ACC-SRD-007",
  adapter: "web",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await parsedFiles(context, (rel) => /\.[jt]sx$|\.jsx?$/.test(rel))) {
      const labelTargets = new Set<string>();
      let dynamicLabelTarget = false;
      const inputs: Array<{ node: ts.Node; element: ts.JsxOpeningLikeElement }> = [];
      walk(parsed.source, (node) => {
        const element = opening(node);
        if (!element) return;
        const name = tagName(element);
        if (/label$/i.test(name)) {
          const target = attributes(element).names.get("htmlFor") ?? attributes(element).names.get("for");
          if (target) {
            const value = literalAttribute(target);
            if (value === undefined) dynamicLabelTarget = true;
            else labelTargets.add(value);
          }
        }
        if (name === "input" || name === "textarea" || name === "select") inputs.push({ node, element });
      });
      for (const { node, element } of inputs) {
        const { names, spread } = attributes(element);
        if (spread) continue;
        const type = literalAttribute(names.get("type"));
        if (type !== undefined && hiddenInputTypes.has(type)) continue;
        if (names.has("aria-label") || names.has("aria-labelledby") || names.has("title") || names.has("hidden")) continue;
        const wrapped = ancestors(node).some((ancestor) => {
          const parentElement = ts.isJsxElement(ancestor) ? ancestor.openingElement : undefined;
          return parentElement ? labelingWrapper.test(tagName(parentElement)) : false;
        });
        if (wrapped) continue;
        const id = names.get("id");
        if (id) {
          const value = literalAttribute(id);
          if (value === undefined || labelTargets.has(value)) continue;
          if (dynamicLabelTarget) continue;
        }
        hits.push(hit(parsed, element, "Form field has no label, aria-label or aria-labelledby.", `<${tagName(element)}> without accessible name`, "high"));
      }
    }
    return hits;
  }
};

export const astImageWithoutAlt: StaticValidator = {
  ruleId: "ACC-SRD-003",
  adapter: "web",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await parsedFiles(context, (rel) => /\.[jt]sx$|\.jsx?$/.test(rel))) {
      walk(parsed.source, (node) => {
        const element = opening(node);
        if (!element || tagName(element) !== "img") return;
        const { names, spread } = attributes(element);
        if (spread || names.has("alt") || names.has("aria-hidden")) return;
        const role = literalAttribute(names.get("role"));
        if (role === "presentation" || role === "none") return;
        if (names.has("aria-label") || names.has("aria-labelledby")) return;
        hits.push(hit(parsed, element, "img element has no alt attribute.", "<img> without alt", "high"));
      });
    }
    return hits;
  }
};

export const astWebValidators: readonly StaticValidator[] = [astEffectListenerCleanup, astWebStorageTokens, astInputWithoutLabel, astImageWithoutAlt];
