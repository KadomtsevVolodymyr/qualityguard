import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { filesWhere, isCodeFile, isTestPath, readText } from "./server-files.js";
import { enclosingBlock, hitAt, isLiteral, isSanitized, referencesRequest, splitCallArguments } from "./server-text.js";

const webCodeFiles = (context: ValidatorContext) => filesWhere(context, (rel) => isCodeFile(rel) && !isTestPath(rel));

const wildcardOrigin = /\borigin\s*:\s*(?:(['"`])\*\1|true\b)/g;
const credentialsTrue = /\bcredentials\s*:\s*true\b/;
const pythonCors = /\bCORS\s*\(/g;
const headerWildcard = /Access-Control-Allow-Origin['"]?\s*[,:]\s*['"`]\*['"`]/i;
const headerReflection = /Access-Control-Allow-Origin['"]?\s*[,:]\s*(?:req|request|ctx\.request)\.(?:headers|get)/i;
const headerCredentials = /Access-Control-Allow-Credentials['"]?\s*[,:]\s*['"`]?true/i;

export const serverCorsWildcardCredentials: StaticValidator = {
  ruleId: "SEC-WEB-005",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await webCodeFiles(context)) {
      const text = await readText(context, file);
      for (const match of text.matchAll(wildcardOrigin)) {
        const block = enclosingBlock(text, match.index ?? 0);
        if (block && credentialsTrue.test(block)) {
          hits.push(hitAt(file, text, match.index ?? 0, "CORS allows any origin while credentials are enabled.", "CORS origin with credentials", "high"));
        }
      }
      for (const match of text.matchAll(pythonCors)) {
        const open = (match.index ?? 0) + match[0].length - 1;
        const args = splitCallArguments(text, open)?.join(", ") ?? "";
        if (/\borigins?\s*=\s*['"]\*['"]/.test(args) && /supports_credentials\s*=\s*True/.test(args)) {
          hits.push(hitAt(file, text, match.index ?? 0, "CORS allows any origin while credentials are enabled.", "CORS(origins='*', supports_credentials=True)", "high"));
        }
      }
      if (headerCredentials.test(text)) {
        const wildcard = headerWildcard.exec(text);
        if (wildcard) hits.push(hitAt(file, text, wildcard.index, "Access-Control-Allow-Origin is '*' while credentials are allowed.", "ACAO wildcard with ACAC true", "high"));
        const reflected = headerReflection.exec(text);
        if (reflected) hits.push(hitAt(file, text, reflected.index, "Request Origin is reflected while credentials are allowed.", "ACAO reflects request origin with ACAC true", "high"));
      }
    }
    return hits;
  }
};

const cookieFlags = ["httpOnly", "secure", "sameSite"] as const;

export const serverCookieFlags: StaticValidator = {
  ruleId: "SES-LIF-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await webCodeFiles(context)) {
      const text = await readText(context, file);
      for (const match of text.matchAll(/\b(?:res|response|reply)\.cookie\s*\(|\bctx\.cookies\.set\s*\(/g)) {
        const args = splitCallArguments(text, (match.index ?? 0) + match[0].length - 1);
        const options = args?.[2];
        if (!args || args.length < 2) continue;
        const optionsBody = options === undefined ? "{}" : options;
        if (!optionsBody.startsWith("{")) continue;
        const missing = cookieFlags.filter((flag) => !new RegExp(`\\b${flag}\\s*:`).test(optionsBody) || new RegExp(`\\b${flag}\\s*:\\s*false\\b`).test(optionsBody));
        if (missing.length === 0) continue;
        hits.push(hitAt(file, text, match.index ?? 0, `Cookie set without required flags: ${missing.join(", ")}.`, `cookie options missing ${missing.join(", ")}`, "medium"));
      }
      for (const match of text.matchAll(/['"`]Set-Cookie['"`]\s*,\s*(['"`])([^'"`\n]*)\1/gi)) {
        const value = match[2] ?? "";
        const missing = [
          !/HttpOnly/i.test(value) && "HttpOnly",
          !/;\s*Secure/i.test(value) && "Secure",
          !/SameSite=/i.test(value) && "SameSite"
        ].filter((flag): flag is string => typeof flag === "string");
        if (missing.length === 0) continue;
        hits.push(hitAt(file, text, match.index ?? 0, `Set-Cookie header without required flags: ${missing.join(", ")}.`, `Set-Cookie missing ${missing.join(", ")}`, "medium"));
      }
    }
    return hits;
  }
};

const htmlSinks: ReadonlyArray<{ pattern: RegExp; group: number; label: string }> = [
  { pattern: /\.(?:inner|outer)HTML\s*=(?!=)\s*([^\n;]+)/g, group: 1, label: "innerHTML/outerHTML assignment" },
  { pattern: /\bv-html\s*=\s*"([^"\n]*)"/g, group: 1, label: "v-html binding" },
  { pattern: /\{@html\s+([^}\n]+)\}/g, group: 1, label: "Svelte {@html} block" }
];

export const serverInnerHtmlSink: StaticValidator = {
  ruleId: "SEC-WEB-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await webCodeFiles(context)) {
      const text = await readText(context, file);
      for (const sink of htmlSinks) {
        for (const match of text.matchAll(sink.pattern)) {
          const expression = (match[sink.group] ?? "").trim();
          if (expression === "" || isLiteral(expression) || isSanitized(expression, text)) continue;
          hits.push(hitAt(file, text, match.index ?? 0, `${sink.label} receives a non-literal value without sanitization.`, sink.label, "medium"));
        }
      }
    }
    return hits;
  }
};

export const serverDangerouslySetInnerHtml: StaticValidator = {
  ruleId: "SEC-WEB-002",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await webCodeFiles(context)) {
      const text = await readText(context, file);
      for (const match of text.matchAll(/dangerouslySetInnerHTML\s*=\s*\{\s*\{\s*__html\s*:\s*([^}]+?)\s*\}/g)) {
        const expression = (match[1] ?? "").trim();
        if (isLiteral(expression) || isSanitized(expression, text)) continue;
        hits.push(hitAt(file, text, match.index ?? 0, "dangerouslySetInnerHTML receives a value that is not passed through a sanitizer.", "dangerouslySetInnerHTML", "medium"));
      }
    }
    return hits;
  }
};

export const serverEvalRequestData: StaticValidator = {
  ruleId: "SEC-INJ-006",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => isCodeFile(rel) || rel.endsWith(".py"))) {
      if (isTestPath(file)) continue;
      const text = await readText(context, file);
      for (const match of text.matchAll(/(?<![\w$.])eval\s*\(|\bnew\s+Function\s*\(/g)) {
        const args = splitCallArguments(text, (match.index ?? 0) + match[0].length - 1);
        if (!args || !args.some(referencesRequest)) continue;
        hits.push(hitAt(file, text, match.index ?? 0, "Dynamic code evaluation receives request data.", match[0].replace(/\s*\($/, "").trim(), "high"));
      }
    }
    return hits;
  }
};

const expressApp = /\bexpress\s*\(\s*\)/;
const helmetUsage = /require\(\s*['"]helmet['"]\s*\)|from\s+['"]helmet['"]|\bhelmet\s*\(/;
const baselineHeaders = /X-Content-Type-Options|nosniff|Referrer-Policy|Content-Security-Policy/i;

export const serverExpressSecurityHeaders: StaticValidator = {
  ruleId: "SEC-WEB-007",
  adapter: "server",
  supports: (manifest) => manifest.detections.some((d) => d.technology === "express"),
  async run(context) {
    const files = await webCodeFiles(context);
    const texts = await Promise.all(files.map((file) => readText(context, file).then((text) => ({ file, text }))));
    if (texts.some(({ text }) => helmetUsage.test(text) || baselineHeaders.test(text))) return [];
    const hits: ValidatorHit[] = [];
    for (const { file, text } of texts) {
      const match = expressApp.exec(text);
      if (!match) continue;
      hits.push(hitAt(file, text, match.index, "Express app sets no baseline security headers (no helmet or equivalent found).", "express() without helmet", "medium"));
    }
    return hits;
  }
};
