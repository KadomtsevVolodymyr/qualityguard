import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { basename, filesWhere, isDockerfile, isExampleEnvFile, isTestPath, readText } from "./server-files.js";
import { hitOnLine } from "./server-text.js";

const kubernetesChecks: ReadonlyArray<{ pattern: RegExp; observed: string; label: string }> = [
  { pattern: /^\s*(?:-\s*)?privileged:\s*true\b/, observed: "Container runs in privileged mode.", label: "privileged: true" },
  { pattern: /runAsNonRoot:\s*false\b/, observed: "Container is allowed to run as root.", label: "runAsNonRoot: false" },
  { pattern: /runAsUser:\s*0\s*$/, observed: "Container runs as UID 0.", label: "runAsUser: 0" },
  { pattern: /allowPrivilegeEscalation:\s*true\b/, observed: "Container allows privilege escalation.", label: "allowPrivilegeEscalation: true" }
];

export const serverK8sPrivilegedWorkload: StaticValidator = {
  ruleId: "INF-KUB-003",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => /\.ya?ml$/.test(rel) && !/(^|\/)\.github\//.test(rel))) {
      const text = await readText(context, file);
      if (!/^apiVersion:/m.test(text) || !/^kind:/m.test(text)) continue;
      text.split("\n").forEach((line, index) => {
        for (const check of kubernetesChecks) {
          if (check.pattern.test(line)) hits.push(hitOnLine(file, index + 1, check.observed, check.label, "high"));
        }
      });
    }
    return hits;
  }
};

const terraformChecks: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\bacl\s*=\s*"public-read(?:-write)?"/, label: "acl = public-read" },
  { pattern: /\b(?:block_public_acls|block_public_policy|ignore_public_acls|restrict_public_buckets)\s*=\s*false\b/, label: "public access block disabled" },
  { pattern: /\bmember\s*=\s*"(?:allUsers|allAuthenticatedUsers)"/, label: "IAM member allUsers or allAuthenticatedUsers" }
];

export const serverTerraformPublicStorage: StaticValidator = {
  ruleId: "INF-IAC-003",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => rel.endsWith(".tf"))) {
      const text = await readText(context, file);
      text.split("\n").forEach((line, index) => {
        for (const check of terraformChecks) {
          if (check.pattern.test(line)) hits.push(hitOnLine(file, index + 1, "Storage bucket is publicly accessible or its public access block is disabled.", check.label, "high"));
        }
      });
    }
    return hits;
  }
};

const debugNamedOut = /(dev|local|test|example|sample)/i;
const productionPath = /(^|[\/._-])(prod|production|release)([\/._-]|$)/i;
const debugPython = /^\s*(?:DEBUG|app\.debug)\s*=\s*True\b|\bapp\.run\([^)]*\bdebug\s*=\s*True/;
const debugSetting = /\b[A-Z_]*DEBUG\b["']?\s*[:=]\s*["']?(?:true|1|on|yes)\b|\bdebug["']?\s*:\s*true\b/i;

function inProductionScope(rel: string): boolean {
  const name = basename(rel);
  if (debugNamedOut.test(name)) return false;
  if (isDockerfile(rel) || productionPath.test(rel)) return true;
  return /^(settings|config)[^/]*\.py$/.test(name);
}

export const serverDebugModeProduction: StaticValidator = {
  ruleId: "PRD-DBG-001",
  adapter: "server",
  supports: () => true,
  async run(context: ValidatorContext) {
    const hits: ValidatorHit[] = [];
    for (const file of await filesWhere(context, (rel) => !isTestPath(rel) && !isExampleEnvFile(rel) && inProductionScope(rel))) {
      const isPython = file.endsWith(".py");
      const pattern = isPython ? debugPython : debugSetting;
      (await readText(context, file)).split("\n").forEach((line, index) => {
        const match = pattern.exec(line);
        if (!match) return;
        hits.push(hitOnLine(file, index + 1, "Debug mode is enabled in a production configuration.", match[0].trim(), "medium"));
      });
    }
    return hits;
  }
};
