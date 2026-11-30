import { parse } from "yaml";
import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import {
  blankComments,
  closingIndex,
  dartFiles,
  escapeRegExp,
  hasDetection,
  lineOf
} from "./mobile-util.js";
import { mobileLifecycleValidators } from "./mobile-lifecycle.js";

const sensitiveName = /(token|password|passwd|secret|api[_-]?key|credential)/i;
const sensitiveIdentifier = /\b\w*(token|password|passwd|secret|apikey|credential)\w*\b/i;
const stringLiteral = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g;

function sensitiveArguments(args: string): boolean {
  if (/\$\{?[\w.]*(token|password|passwd|secret|apikey|api_key|credential)/i.test(args)) return true;
  return sensitiveIdentifier.test(args.replace(stringLiteral, "''"));
}

export const flutterSensitivePrint: StaticValidator = {
  ruleId: "PRV-LOG-001",
  adapter: "flutter",
  supports: (manifest) => hasDetection(manifest, "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of dartFiles(context.manifest)) {
      const text = blankComments(await context.readFile(file));
      for (const call of text.matchAll(/\b(print|debugPrint)\s*\(/g)) {
        const open = (call.index ?? 0) + call[0].length - 1;
        const close = closingIndex(text, open);
        const args = text.slice(open, close < 0 ? text.length : close + 1);
        if (!sensitiveArguments(args)) continue;
        const line = lineOf(text, call.index ?? 0);
        hits.push({
          location: { file, line },
          observed: `${call[1]} call prints a value named like a credential or token.`,
          evidence: `${call[1]} with sensitive identifier at ${file}:${line} (value not reproduced)`,
          confidence: "medium"
        });
      }
    }
    return hits;
  }
};

const localHosts = /^(localhost|127\.0\.0\.1|10\.0\.2\.2|10\.0\.3\.2|0\.0\.0\.0|\[::1\]|www\.w3\.org)(:|$)/;

export const flutterCleartextUrl: StaticValidator = {
  ruleId: "SEC-TLS-001",
  adapter: "flutter",
  supports: (manifest) => hasDetection(manifest, "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of dartFiles(context.manifest)) {
      const text = blankComments(await context.readFile(file));
      for (const literal of text.matchAll(/(['"])http:\/\/([^'"\s/\\]+)/g)) {
        const host = literal[2] ?? "";
        if (localHosts.test(host)) continue;
        const line = lineOf(text, literal.index ?? 0);
        hits.push({
          location: { file, line },
          observed: "Hardcoded plain http:// URL to a non-local host.",
          evidence: `http://${host.replace(/[/?#].*$/, "")} at ${file}:${line}`,
          confidence: "medium"
        });
      }
    }
    return hits;
  }
};

export const flutterPubspecUnpinned: StaticValidator = {
  ruleId: "SUP-DEP-003",
  adapter: "flutter",
  supports: (manifest) => hasDetection(manifest, "flutter", "dart"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of context.manifest.sourceFiles.filter((f) => f.endsWith("pubspec.yaml"))) {
      const text = await context.readFile(file);
      let doc: unknown;
      try {
        doc = parse(text);
      } catch {
        continue;
      }
      if (typeof doc !== "object" || doc === null) continue;
      for (const section of ["dependencies", "dev_dependencies"] as const) {
        const entries = (doc as Record<string, unknown>)[section];
        if (typeof entries !== "object" || entries === null) continue;
        for (const [name, value] of Object.entries(entries)) {
          if (value !== "any") continue;
          const index = text.search(new RegExp(`^\\s*${escapeRegExp(name)}\\s*:\\s*any\\b`, "m"));
          const line = index < 0 ? 1 : lineOf(text, index);
          hits.push({
            location: { file, line },
            observed: `${section} entry "${name}" uses the unconstrained version "any".`,
            evidence: `${name}: any at ${file}:${line}`,
            confidence: "high"
          });
        }
      }
    }
    return hits;
  }
};

const jsSources = (context: ValidatorContext): string[] =>
  context.manifest.sourceFiles.filter((f) => /\.(tsx?|jsx?)$/.test(f) && !/(^|\/)(test|__tests__)\//.test(f));

export const mobileTokenStorage: StaticValidator = {
  ruleId: "STO-LOC-001",
  adapter: "react-native",
  supports: (manifest) => hasDetection(manifest, "react-native", "expo", "flutter"),
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of jsSources(context)) {
      const text = blankComments(await context.readFile(file));
      if (!text.includes("AsyncStorage")) continue;
      for (const call of text.matchAll(/\bAsyncStorage\s*\.\s*setItem\s*\(/g)) {
        const open = (call.index ?? 0) + call[0].length - 1;
        const close = closingIndex(text, open);
        const args = text.slice(open, close < 0 ? text.length : close + 1);
        const key = /^\(\s*(['"])([^'"]*)\1/.exec(args)?.[2] ?? "";
        if (!sensitiveName.test(key) && !sensitiveIdentifier.test(args.replace(stringLiteral, "''"))) continue;
        const line = lineOf(text, call.index ?? 0);
        hits.push({
          location: { file, line },
          observed: "AsyncStorage.setItem stores a token or credential in plain-text storage.",
          evidence: `AsyncStorage.setItem with sensitive key or value at ${file}:${line}`,
          confidence: "medium"
        });
      }
    }
    for (const file of dartFiles(context.manifest)) {
      const text = blankComments(await context.readFile(file));
      if (!/package:shared_preferences\//.test(text)) continue;
      const constants = new Map<string, string>();
      for (const c of text.matchAll(/\b(?:static\s+)?(?:const|final)\s+(?:String\s+)?(\w+)\s*=\s*(['"])([^'"]*)\2/g)) constants.set(c[1] ?? "", c[3] ?? "");
      for (const call of text.matchAll(/\.set(?:String|StringList)\s*\(/g)) {
        const open = (call.index ?? 0) + call[0].length - 1;
        const close = closingIndex(text, open);
        const args = text.slice(open + 1, close < 0 ? text.length : close);
        const comma = args.indexOf(",");
        const keyArg = (comma < 0 ? args : args.slice(0, comma)).trim();
        const valueArg = comma < 0 ? "" : args.slice(comma + 1);
        const resolved = constants.get(keyArg) ?? keyArg;
        const keyText = keyArg.replace(stringLiteral, "''");
        if (!sensitiveName.test(resolved) && !sensitiveIdentifier.test(keyText) && !sensitiveIdentifier.test(valueArg.replace(stringLiteral, "''"))) continue;
        const line = lineOf(text, call.index ?? 0);
        hits.push({
          location: { file, line },
          observed: "SharedPreferences stores a token or credential in plain-text storage.",
          evidence: `SharedPreferences set call with sensitive key at ${file}:${line}`,
          confidence: "medium"
        });
      }
    }
    return hits;
  }
};

export const mobileCodeValidators: readonly StaticValidator[] = [
  ...mobileLifecycleValidators,
  flutterSensitivePrint,
  flutterCleartextUrl,
  flutterPubspecUnpinned,
  mobileTokenStorage
];
