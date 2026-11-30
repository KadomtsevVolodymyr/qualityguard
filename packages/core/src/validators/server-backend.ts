import type { StaticValidator, ValidatorHit } from "./types.js";
import { filesWhere, isCodeFile, isDocOrLock, isTestPath, readText } from "./server-files.js";
import { hitAt, referencesRequest, splitCallArguments } from "./server-text.js";

const sqlKeyword = /\b(?:select|insert|update|delete|where|values)\b/i;
const sqlCall = /\.(?:query|execute|executeQuery|raw|queryRaw|executeRaw|\$queryRawUnsafe|\$executeRawUnsafe)\s*\(|(?<![\w$.])(?:query|execute)\s*\(/g;

function interpolatesRequest(argument: string): boolean {
  if (!sqlKeyword.test(argument)) return false;
  if (argument.startsWith("`")) {
    return [...argument.matchAll(/\$\{([^}]*)\}/g)].some((m) => referencesRequest(m[1] ?? ""));
  }
  if (/^[fF]['"]/.test(argument)) return [...argument.matchAll(/\{([^}]*)\}/g)].some((m) => referencesRequest(m[1] ?? ""));
  if (/['"]\s*\+|\+\s*['"]/.test(argument) || /\.format\s*\(/.test(argument)) return referencesRequest(argument);
  return false;
}

export const serverSqlInterpolation: StaticValidator = {
  ruleId: "SEC-INJ-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => (isCodeFile(rel) || rel.endsWith(".py")) && !isTestPath(rel))) {
      const text = await readText(context, file);
      for (const match of text.matchAll(sqlCall)) {
        const args = splitCallArguments(text, (match.index ?? 0) + match[0].length - 1);
        const first = args?.[0];
        if (!first || !interpolatesRequest(first)) continue;
        hits.push(hitAt(file, text, match.index ?? 0, "SQL text is built by interpolating request data instead of bound parameters.", "SQL call with request value in query text", "medium"));
      }
    }
    return hits;
  }
};

const jwtCall = /\bjwt\.(?:verify|decode)\s*\(/g;

export const serverJwtUnsafeVerify: StaticValidator = {
  ruleId: "SES-LIF-007",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => (isCodeFile(rel) || rel.endsWith(".py")) && !isTestPath(rel))) {
      const text = await readText(context, file);
      for (const match of text.matchAll(jwtCall)) {
        const args = splitCallArguments(text, (match.index ?? 0) + match[0].length - 1);
        if (!args) continue;
        const joined = args.join(", ");
        const problem = [
          /algorithms\s*[:=]\s*\[[^\]]*['"`]none['"`]/i.test(joined) && "algorithm none accepted",
          /ignoreExpiration\s*:\s*true\b/.test(joined) && "expiry check ignored",
          /verify_signature['"]?\s*:\s*False\b/.test(joined) && "signature verification disabled",
          /verify_exp['"]?\s*:\s*False\b/.test(joined) && "expiry check disabled"
        ].filter((entry): entry is string => typeof entry === "string");
        if (problem.length === 0) continue;
        hits.push(hitAt(file, text, match.index ?? 0, `JWT verification weakened: ${problem.join("; ")}.`, match[0].replace(/\s*\($/, ""), "high"));
      }
    }
    return hits;
  }
};

const weakDigest = /\bcreateHash\(\s*['"`](md5|sha1)['"`]\s*\)|\bhashlib\.(md5|sha1)\(|\bMessageDigest\.getInstance\(\s*"(MD5|SHA-?1)"\s*\)/gi;
const passwordWord = /pass(?:word|wd|phrase)|\bpwd\b|passwd/i;

export const serverWeakPasswordHash: StaticValidator = {
  ruleId: "AUT-PWD-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => (isCodeFile(rel) || rel.endsWith(".py")) && !isTestPath(rel))) {
      const text = await readText(context, file);
      const lines = text.split("\n");
      for (const match of text.matchAll(weakDigest)) {
        const line = text.slice(0, match.index ?? 0).split("\n").length;
        const window = lines.slice(line - 1, line + 3).join("\n");
        if (!passwordWord.test(window)) continue;
        hits.push(hitAt(file, text, match.index ?? 0, "Password is hashed with a fast digest (MD5 or SHA-1) instead of a password hash.", match[0].trim(), "medium"));
      }
    }
    return hits;
  }
};

const tlsDisabled: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: "rejectUnauthorized: false", pattern: /\brejectUnauthorized\s*[:=]\s*false\b/g },
  { label: "NODE_TLS_REJECT_UNAUTHORIZED=0", pattern: /\bNODE_TLS_REJECT_UNAUTHORIZED\s*[:=]\s*['"]?0['"]?/g },
  { label: "verify=False", pattern: /\bverify\s*=\s*False\b/g },
  { label: "unverified SSL context", pattern: /\b_create_unverified_context\s*\(|\bssl\.CERT_NONE\b/g },
  { label: "check_hostname=False", pattern: /\bcheck_hostname\s*=\s*False\b/g },
  { label: "InsecureSkipVerify: true", pattern: /\bInsecureSkipVerify\s*:\s*true\b/g }
];

export const serverTlsVerificationDisabled: StaticValidator = {
  ruleId: "SEC-TLS-003",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => !isDocOrLock(rel) && !isTestPath(rel))) {
      const text = await readText(context, file);
      for (const check of tlsDisabled) {
        for (const match of text.matchAll(check.pattern)) {
          hits.push(hitAt(file, text, match.index ?? 0, "Certificate or hostname verification is disabled.", check.label, "high"));
        }
      }
    }
    return hits;
  }
};
