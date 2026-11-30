import type { StaticValidator, ValidatorHit } from "./types.js";
import { filesWhere, isDockerfile, readText } from "./server-files.js";
import { hitOnLine } from "./server-text.js";

interface Instruction {
  line: number;
  keyword: string;
  args: string;
}

function parseDockerfile(text: string): Instruction[] {
  const instructions: Instruction[] = [];
  const lines = text.split("\n");
  let pending = "";
  let pendingLine = 0;
  lines.forEach((raw, index) => {
    const trimmed = raw.trim();
    if (pending === "") {
      if (trimmed === "" || trimmed.startsWith("#")) return;
      pendingLine = index + 1;
      pending = trimmed;
    } else {
      pending = `${pending} ${trimmed}`;
    }
    if (pending.endsWith("\\")) {
      pending = pending.slice(0, -1).trim();
      return;
    }
    const match = /^([A-Za-z]+)\s*(.*)$/.exec(pending);
    if (match) instructions.push({ line: pendingLine, keyword: (match[1] ?? "").toUpperCase(), args: match[2] ?? "" });
    pending = "";
  });
  return instructions;
}

const dockerFiles = (context: Parameters<StaticValidator["run"]>[0]) => filesWhere(context, isDockerfile);

export const serverDockerRootUser: StaticValidator = {
  ruleId: "INF-DOC-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await dockerFiles(context)) {
      const instructions = parseDockerfile(await readText(context, file));
      const froms = instructions.filter((i) => i.keyword === "FROM");
      const lastFrom = froms[froms.length - 1];
      if (!lastFrom) continue;
      const users = instructions.filter((i) => i.keyword === "USER" && i.line > lastFrom.line);
      const lastUser = users[users.length - 1];
      if (!lastUser) {
        hits.push(hitOnLine(file, lastFrom.line, "Final image stage sets no USER, so the process runs as root.", "no USER in final stage", "medium"));
      } else if (/^(root|0)(:\S*)?$/.test(lastUser.args.trim())) {
        hits.push(hitOnLine(file, lastUser.line, "Final image stage runs as root.", `USER ${lastUser.args.trim()}`, "high"));
      }
    }
    return hits;
  }
};

export const serverDockerLatestTag: StaticValidator = {
  ruleId: "INF-DOC-002",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await dockerFiles(context)) {
      const aliases = new Set<string>();
      for (const instruction of parseDockerfile(await readText(context, file))) {
        if (instruction.keyword !== "FROM") continue;
        const tokens = instruction.args.split(/\s+/).filter((t) => t !== "" && !t.startsWith("--"));
        const image = tokens[0] ?? "";
        const alias = tokens[1]?.toUpperCase() === "AS" ? tokens[2] : undefined;
        const reference = image.toLowerCase();
        const isDynamic = image.includes("$") || image.includes("@sha256:") || image.toLowerCase() === "scratch" || aliases.has(reference);
        if (alias) aliases.add(alias.toLowerCase());
        if (image === "" || isDynamic) continue;
        const name = image.slice(image.lastIndexOf("/") + 1);
        const tag = name.includes(":") ? name.slice(name.indexOf(":") + 1) : "latest";
        if (tag !== "latest") continue;
        hits.push(hitOnLine(file, instruction.line, "Base image uses the floating latest tag or no tag.", `FROM ${image}`, "high"));
      }
    }
    return hits;
  }
};

const secretName = /PASSWORD|PASSWD|SECRET|TOKEN|API_?KEY|PRIVATE_?KEY|ACCESS_?KEY|CREDENTIAL/i;
const secretSourceFile = /(^|\/)\.env(\.[^/]*)?$|(^|\/)id_(rsa|dsa|ecdsa|ed25519)$|\.(p12|pfx|jks|keystore)$|(^|\/)[^/]*private[^/]*\.(pem|key)$/i;

function assignedValue(args: string, keyword: string): { key: string; value: string } | undefined {
  const trimmed = args.trim();
  const equals = /^([A-Za-z_][A-Za-z0-9_]*)=(\S*)/.exec(trimmed);
  if (equals) return { key: equals[1] ?? "", value: (equals[2] ?? "").replace(/^(['"])(.*)\1$/, "$2") };
  const spaced = /^([A-Za-z_][A-Za-z0-9_]*)\s+(.+)$/.exec(trimmed);
  if (spaced && keyword === "ENV") return { key: spaced[1] ?? "", value: spaced[2] ?? "" };
  return undefined;
}

export const serverDockerSecretLayers: StaticValidator = {
  ruleId: "INF-DOC-005",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await dockerFiles(context)) {
      for (const instruction of parseDockerfile(await readText(context, file))) {
        if (instruction.keyword === "ENV" || instruction.keyword === "ARG") {
          const assignment = assignedValue(instruction.args, instruction.keyword);
          if (!assignment || !secretName.test(assignment.key)) continue;
          const value = assignment.value.trim();
          if (value === "" || value.startsWith("$")) continue;
          hits.push(hitOnLine(file, instruction.line, `${instruction.keyword} stores a literal secret value in an image layer; value redacted.`, `${instruction.keyword} ${assignment.key}`, "high"));
        } else if (instruction.keyword === "COPY" || instruction.keyword === "ADD") {
          const sources = instruction.args.split(/\s+/).filter((t) => t !== "" && !t.startsWith("--"));
          sources.slice(0, -1).forEach((source) => {
            if (!secretSourceFile.test(source)) return;
            hits.push(hitOnLine(file, instruction.line, "Credential file is copied into the image and persists in its layers.", `${instruction.keyword} ${source}`, "high"));
          });
        }
      }
    }
    return hits;
  }
};
