import ts from "typescript";
import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { filesWhere, readText } from "./server-files.js";
import {
  ancestors,
  declaresName,
  dottedName,
  hit,
  importsModule,
  isJsxPath,
  isScriptPath,
  objectShape,
  parsedFiles,
  rootIdentifier,
  stringValue,
  unwrap,
  walk,
  hasComment
} from "./ast-util.js";

const serverFiles = (context: ValidatorContext) => parsedFiles(context, (rel) => !isJsxPath(rel));

const axiosMethods = new Map<string, number>([
  ["get", 1],
  ["delete", 1],
  ["head", 1],
  ["options", 1],
  ["post", 2],
  ["put", 2],
  ["patch", 2],
  ["request", 0]
]);

const timeoutKeys = ["timeout", "signal", "cancelToken"];
const urlLikeName = /url|uri|endpoint|href/i;

function looksLikeUrl(expression: ts.Expression): boolean {
  const node = unwrap(expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) return true;
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return looksLikeUrl(node.left) || looksLikeUrl(node.right);
  if (ts.isIdentifier(node)) return urlLikeName.test(node.text);
  if (ts.isPropertyAccessExpression(node)) return urlLikeName.test(node.name.text);
  return false;
}

function configLacksTimeout(config: ts.Expression | undefined): boolean {
  if (!config) return true;
  const shape = objectShape(config);
  if (!shape || shape.opaque) return false;
  return !timeoutKeys.some((key) => shape.names.has(key));
}

async function projectSetsAxiosDefaultTimeout(context: ValidatorContext): Promise<boolean> {
  for (const file of await filesWhere(context, isScriptPath)) {
    if (/axios\s*\.\s*defaults\s*\.\s*timeout\s*=/.test(await readText(context, file))) return true;
  }
  return false;
}

export const astOutboundHttpTimeout: StaticValidator = {
  ruleId: "BE-TMO-001",
  adapter: "server",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    const defaultTimeout = await projectSetsAxiosDefaultTimeout(context);
    for (const parsed of await serverFiles(context)) {
      const { source } = parsed;
      const text = source.text;
      if (/["']use client["']/.test(text) || /\b(?:window|document|localStorage)\./.test(text)) continue;
      const fetchIsGlobal = !declaresName(source, "fetch") || importsModule(source, /^(?:node-fetch|undici|cross-fetch)$/);
      const axiosImported = importsModule(source, /^axios$/) && !defaultTimeout;
      walk(source, (node) => {
        if (!ts.isCallExpression(node) || node.arguments.some(ts.isSpreadElement)) return;
        const callee = unwrap(node.expression);
        if (fetchIsGlobal && ts.isIdentifier(callee) && callee.text === "fetch") {
          const first = node.arguments[0];
          if (!first || !looksLikeUrl(first)) return;
          if (node.arguments.length === 1 || (node.arguments.length === 2 && configLacksTimeout(node.arguments[1]))) {
            hits.push(hit(parsed, node, "Outbound fetch call has no timeout or AbortSignal.", "fetch without signal", "high"));
          }
          return;
        }
        if (!axiosImported) return;
        if (ts.isIdentifier(callee) && callee.text === "axios") {
          const config = node.arguments[0];
          if (config && objectShape(config) && configLacksTimeout(config)) {
            hits.push(hit(parsed, node, "Outbound axios call has no timeout.", "axios(config) without timeout", "high"));
          }
          return;
        }
        if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) && callee.expression.text === "axios") {
          const index = axiosMethods.get(callee.name.text);
          if (index === undefined) return;
          const first = node.arguments[0];
          if (!first || (index > 0 && !looksLikeUrl(first))) return;
          if (index === 0 && !objectShape(first)) return;
          if (node.arguments.length > index + 1) return;
          if (configLacksTimeout(node.arguments[index])) {
            hits.push(hit(parsed, node, "Outbound axios call has no timeout.", `axios.${callee.name.text} without timeout`, "high"));
          }
        }
      });
    }
    return hits;
  }
};

const cleanupCalls = /^(?:close|end|destroy|unlink|disconnect|release|rmdir|rm|kill|cancel|abort|quit|dispose|unref)$/;

function isCleanupStatement(statement: ts.Statement): boolean {
  if (!ts.isExpressionStatement(statement)) return false;
  const expression = unwrap(statement.expression);
  if (!ts.isCallExpression(expression)) return false;
  const callee = unwrap(expression.expression);
  return ts.isPropertyAccessExpression(callee) && cleanupCalls.test(callee.name.text);
}

function emptyHandler(source: ts.SourceFile, argument: ts.Expression | undefined): boolean {
  if (!argument) return false;
  const node = unwrap(argument);
  if (!ts.isArrowFunction(node) && !ts.isFunctionExpression(node)) return false;
  return ts.isBlock(node.body) && node.body.statements.length === 0 && !hasComment(source, node.body);
}

export const astSwallowedErrors: StaticValidator = {
  ruleId: "BE-ERR-003",
  adapter: "server",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await serverFiles(context)) {
      const { source } = parsed;
      walk(source, (node) => {
        if (ts.isCatchClause(node)) {
          const block = node.block;
          if (block.statements.length > 0 || hasComment(source, block)) return;
          const tryBlock = node.parent.tryBlock;
          if (tryBlock.statements.length > 0 && tryBlock.statements.every(isCleanupStatement)) return;
          hits.push(hit(parsed, node, "Empty catch block swallows the error without logging or rethrowing.", "empty catch", "high"));
          return;
        }
        if (!ts.isCallExpression(node)) return;
        const callee = unwrap(node.expression);
        if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== "catch") return;
        if (!emptyHandler(source, node.arguments[0])) return;
        const receiver = unwrap(callee.expression);
        if (ts.isCallExpression(receiver)) {
          const target = unwrap(receiver.expression);
          if (ts.isPropertyAccessExpression(target) && cleanupCalls.test(target.name.text)) return;
        }
        hits.push(hit(parsed, node, "Promise .catch handler is empty and swallows the error.", "empty .catch handler", "high"));
      });
    }
    return hits;
  }
};

const jwtSignTargets = new Set(["jwt.sign", "jsonwebtoken.sign"]);

export const astJwtWithoutExpiry: StaticValidator = {
  ruleId: "SES-LIF-004",
  adapter: "server",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await serverFiles(context)) {
      const { source } = parsed;
      if (!importsModule(source, /^jsonwebtoken$/)) continue;
      walk(source, (node) => {
        if (!ts.isCallExpression(node) || node.arguments.some(ts.isSpreadElement)) return;
        const name = dottedName(node.expression);
        if (!name || !jwtSignTargets.has(name)) return;
        const payload = objectShape(node.arguments[0]);
        if (!payload || payload.opaque || payload.names.has("exp")) return;
        const third = node.arguments[2];
        let options: ts.Expression | undefined = third;
        if (third) {
          const unwrapped = unwrap(third);
          if (ts.isArrowFunction(unwrapped) || ts.isFunctionExpression(unwrapped)) options = undefined;
        }
        if (options) {
          const shape = objectShape(options);
          if (!shape || shape.opaque || shape.names.has("expiresIn") || shape.names.has("noTimestamp")) return;
        }
        hits.push(hit(parsed, node, "JWT is signed without an expiry (no expiresIn option and no exp claim).", `${name} without expiresIn`, "high"));
      });
    }
    return hits;
  }
};

const authRoutePath = /login|signin|sign-in|signup|sign-up|register|otp|password|forgot|reset|token|2fa|mfa/i;
const rateLimitSignal = /express-rate-limit|rate-limiter-flexible|express-slow-down|@nestjs\/throttler|rate-limit|ratelimit|slowDown/i;
const routeMethods = new Set(["post", "all", "put", "patch"]);

export const astExpressAuthRateLimit: StaticValidator = {
  ruleId: "SEC-API-001",
  adapter: "server",
  parsing: "ast",
  supports: (manifest) => manifest.detections.some((d) => d.technology === "express"),
  async run(context) {
    const files = await serverFiles(context);
    for (const file of await filesWhere(context, (rel) => /(^|\/)package\.json$/.test(rel))) {
      if (rateLimitSignal.test(await readText(context, file))) return [];
    }
    if (files.some(({ source }) => rateLimitSignal.test(source.text))) return [];
    const hits: ValidatorHit[] = [];
    for (const parsed of files) {
      const { source } = parsed;
      let hasExpress = false;
      walk(source, (node) => {
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "express" && node.arguments.length === 0) hasExpress = true;
        if (ts.isCallExpression(node) && dottedName(node.expression) === "express.Router") hasExpress = true;
      });
      if (!hasExpress || !importsModule(source, /^express$/)) continue;
      walk(source, (node) => {
        if (!ts.isCallExpression(node)) return;
        const callee = unwrap(node.expression);
        if (!ts.isPropertyAccessExpression(callee) || !routeMethods.has(callee.name.text)) return;
        const path = stringValue(node.arguments[0]);
        if (path === undefined || !authRoutePath.test(path)) return;
        hits.push(hit(parsed, node, `Authentication-style route ${path} is registered and the project has no rate limiter.`, `route ${path} without rate limiter`, "medium"));
      });
    }
    return hits;
  }
};

const responders = new Set(["send", "json", "end", "write", "render"]);
const responseNames = /^(?:res|response|reply|resp)$/;
const devGuard = /NODE_ENV|development|isDev|debug/i;

function mentionsStack(node: ts.Node): ts.Node | undefined {
  let found: ts.Node | undefined;
  walk(node, (child) => {
    if (found) return false;
    if (ts.isFunctionLike(child)) return false;
    if (ts.isPropertyAccessExpression(child) && child.name.text === "stack" && (ts.isIdentifier(unwrap(child.expression)) || ts.isPropertyAccessExpression(unwrap(child.expression)))) {
      found = child;
      return false;
    }
    return true;
  });
  return found;
}

function guardedByEnvironment(node: ts.Node): boolean {
  return ancestors(node).some((ancestor) => {
    if (ts.isIfStatement(ancestor)) return devGuard.test(ancestor.expression.getText());
    if (ts.isConditionalExpression(ancestor)) return devGuard.test(ancestor.condition.getText());
    if (ts.isBinaryExpression(ancestor) && ancestor.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return devGuard.test(ancestor.left.getText());
    return false;
  });
}

export const astStackLeakage: StaticValidator = {
  ruleId: "SEC-API-004",
  adapter: "server",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await serverFiles(context)) {
      walk(parsed.source, (node) => {
        if (ts.isCallExpression(node)) {
          const callee = unwrap(node.expression);
          if (!ts.isPropertyAccessExpression(callee) || !responders.has(callee.name.text)) return;
          const root = rootIdentifier(callee.expression);
          if (!root || !responseNames.test(root)) return;
          const stack = node.arguments.map(mentionsStack).find((entry) => entry !== undefined);
          if (!stack || guardedByEnvironment(node)) return;
          hits.push(hit(parsed, node, "HTTP response includes an error stack trace.", `${callee.name.text} with error.stack`, "high"));
          return;
        }
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
          const target = dottedName(node.left);
          if ((target === "ctx.body" || target === "ctx.response.body") && mentionsStack(node.right) && !guardedByEnvironment(node)) {
            hits.push(hit(parsed, node, "HTTP response includes an error stack trace.", "ctx.body with error.stack", "high"));
          }
        }
      });
    }
    return hits;
  }
};

const otpName = /otp|one[-_]?time|verification[-_]?code|mfa|2fa|totp|sms[-_]?code/i;

function nearestName(node: ts.Node): string | undefined {
  for (const ancestor of ancestors(node)) {
    if ((ts.isFunctionDeclaration(ancestor) || ts.isMethodDeclaration(ancestor)) && ancestor.name && ts.isIdentifier(ancestor.name)) return ancestor.name.text;
    if (ts.isVariableDeclaration(ancestor) && ts.isIdentifier(ancestor.name)) return ancestor.name.text;
    if (ts.isPropertyAssignment(ancestor) && ts.isIdentifier(ancestor.name)) return ancestor.name.text;
    if (ts.isPropertyDeclaration(ancestor) && ts.isIdentifier(ancestor.name)) return ancestor.name.text;
  }
  return undefined;
}

export const astMathRandomOtp: StaticValidator = {
  ruleId: "AUT-MFA-003",
  adapter: "server",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await serverFiles(context)) {
      walk(parsed.source, (node) => {
        if (!ts.isCallExpression(node) || dottedName(node.expression) !== "Math.random") return;
        const name = nearestName(node);
        if (name === undefined || !otpName.test(name)) return;
        hits.push(hit(parsed, node, `One-time code is derived from Math.random in ${name}.`, "Math.random for one-time code", "medium"));
      });
    }
    return hits;
  }
};

const logTargets = /^(?:console|logger|log)$/;
const logMethods = new Set(["log", "info", "debug", "warn", "error", "trace", "verbose"]);
const sensitiveName = /^(?:password|passwd|pwd|secret|client_?secret|api_?key|(?:access|refresh|id|auth|bearer|session)_?token|token|jwt|authorization|private_?key|credentials?)$/i;

function sensitiveValue(node: ts.Expression): ts.Node | undefined {
  const expression = unwrap(node);
  if (ts.isIdentifier(expression)) return sensitiveName.test(expression.text) ? expression : undefined;
  if (ts.isPropertyAccessExpression(expression)) return sensitiveName.test(expression.name.text) ? expression : undefined;
  if (ts.isTemplateExpression(expression)) {
    for (const span of expression.templateSpans) {
      const found = sensitiveValue(span.expression);
      if (found) return found;
    }
    return undefined;
  }
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.PlusToken) return sensitiveValue(expression.left) ?? sensitiveValue(expression.right);
  if (ts.isArrayLiteralExpression(expression)) {
    for (const element of expression.elements) {
      const found = sensitiveValue(element);
      if (found) return found;
    }
    return undefined;
  }
  if (ts.isObjectLiteralExpression(expression)) {
    for (const property of expression.properties) {
      if (ts.isShorthandPropertyAssignment(property) && sensitiveName.test(property.name.text)) return property;
      if (ts.isPropertyAssignment(property)) {
        const found = sensitiveValue(property.initializer);
        if (found) return found;
      }
    }
  }
  return undefined;
}

export const astSensitiveConsoleLog: StaticValidator = {
  ruleId: "OBS-LOG-002",
  adapter: "server",
  parsing: "ast",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const parsed of await parsedFiles(context)) {
      walk(parsed.source, (node) => {
        if (!ts.isCallExpression(node)) return;
        const callee = unwrap(node.expression);
        if (!ts.isPropertyAccessExpression(callee) || !logMethods.has(callee.name.text)) return;
        const receiver = dottedName(callee.expression);
        if (!receiver || !logTargets.test(receiver)) return;
        for (const argument of node.arguments) {
          const found = sensitiveValue(argument);
          if (!found) continue;
          hits.push(hit(parsed, found, "A logging call receives a password, token or other secret value.", `${receiver}.${callee.name.text} logs ${found.getText().slice(0, 40)}`, ts.isIdentifier(unwrap(argument)) || ts.isPropertyAccessExpression(unwrap(argument)) ? "high" : "medium"));
          break;
        }
      });
    }
    return hits;
  }
};

export const astBackendValidators: readonly StaticValidator[] = [
  astOutboundHttpTimeout,
  astSwallowedErrors,
  astJwtWithoutExpiry,
  astExpressAuthRateLimit,
  astStackLeakage,
  astMathRandomOtp,
  astSensitiveConsoleLog
];
