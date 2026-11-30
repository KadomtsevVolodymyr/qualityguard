import type { StaticValidator, ValidatorHit } from "./types.js";
import { filesWhere, isDocOrLock, isEnvFile, isExampleEnvFile, isGitignored, isPlaceholder, readText } from "./server-files.js";
import { hitAt, hitOnLine } from "./server-text.js";

interface TokenFormat {
  label: string;
  pattern: RegExp;
  accept?: (token: string) => boolean;
}

const tokenFormats: readonly TokenFormat[] = [
  { label: "AWS access key ID", pattern: /\bAKIA[0-9A-Z]{16}\b/g, accept: (token) => !token.includes("EXAMPLE") },
  { label: "Stripe live secret key", pattern: /\bsk_live_[0-9A-Za-z]{24,}/g },
  { label: "GitHub token", pattern: /\b(?:gh[pousr]_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{82})\b/g },
  { label: "PEM private key block", pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/g }
];

const jwtSecretAssignment = /\b(JWT_SECRET|JWT_KEY|jwtSecret|jwtKey|jwt_secret|jwt_key|secretOrPrivateKey|secretOrKey)\b\s*(?:[:=]|\|\||\?\?)\s*(['"`])([^'"`\n]{8,})\2/g;

const envSecretKey = /^\s*(?:export\s+)?([A-Za-z0-9_.-]*(?:SECRET|TOKEN|PASSWORD|PASSWD|API_?KEY|PRIVATE_?KEY|ACCESS_?KEY|CREDENTIAL)[A-Za-z0-9_.-]*)\s*=\s*(.*)$/i;
const nonSecretKeySuffix = /(TTL|EXPIRY|EXPIRES|EXPIRATION|TIMEOUT|URL|NAME|FILE|PATH|ENABLED|LENGTH|DAYS|HOST)$/i;

const scannedForTokens = (rel: string): boolean => !isDocOrLock(rel) && !(isEnvFile(rel) && !isExampleEnvFile(rel));

export const serverSecretTokens: StaticValidator = {
  ruleId: "SEC-SCR-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, scannedForTokens)) {
      const text = await readText(context, file);
      for (const format of tokenFormats) {
        for (const match of text.matchAll(format.pattern)) {
          const token = match[0];
          if (format.accept && !format.accept(token)) continue;
          hits.push(hitAt(file, text, match.index ?? 0, `${format.label} literal is committed in source; value redacted.`, format.label, "high"));
        }
      }
      for (const match of text.matchAll(jwtSecretAssignment)) {
        const value = match[3] ?? "";
        if (isPlaceholder(value)) continue;
        hits.push(hitAt(file, text, match.index ?? 0, `${match[1]} is assigned a string literal; value redacted.`, `${match[1]} literal`, "medium"));
      }
    }
    return hits;
  }
};

export const serverCommittedEnvFiles: StaticValidator = {
  ruleId: "SEC-SCR-002",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => isEnvFile(rel) && !isExampleEnvFile(rel))) {
      if (await isGitignored(context, file)) continue;
      const text = await readText(context, file);
      for (const format of tokenFormats) {
        for (const match of text.matchAll(format.pattern)) {
          if (format.accept && !format.accept(match[0])) continue;
          hits.push(hitAt(file, text, match.index ?? 0, `Env file tracked in source contains a ${format.label}; value redacted.`, format.label, "high"));
        }
      }
      const lines = text.split("\n");
      lines.forEach((line, index) => {
        const match = envSecretKey.exec(line);
        if (!match) return;
        const key = match[1] ?? "";
        if (nonSecretKeySuffix.test(key)) return;
        const value = (match[2] ?? "").replace(/\s+#.*$/, "").trim().replace(/^(['"])(.*)\1$/, "$2");
        if (isPlaceholder(value) || /^-?\d+(\.\d+)?$/.test(value)) return;
        hits.push(hitOnLine(file, index + 1, `${key} has a non-empty value in a tracked env file; value redacted.`, `${key} in ${file}`, "medium"));
      });
    }
    return hits;
  }
};
