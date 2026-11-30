import type { StaticValidator, ValidatorContext, ValidatorHit } from "./types.js";
import { filesWhere, readText } from "./server-files.js";
import { hitOnLine } from "./server-text.js";

const workflowFiles = (context: ValidatorContext) => filesWhere(context, (rel) => /(^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(rel));

export const serverGithubUnpinnedAction: StaticValidator = {
  ruleId: "CI-GHA-001",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await workflowFiles(context)) {
      (await readText(context, file)).split("\n").forEach((line, index) => {
        const match = /^\s*(?:-\s+)?uses:\s*['"]?([^\s'"#]+)/.exec(line);
        const spec = match?.[1];
        if (!spec || spec.startsWith("./") || spec.startsWith("docker://")) return;
        const at = spec.lastIndexOf("@");
        if (at < 0) return;
        const owner = spec.split("/")[0];
        if (owner === "actions" || owner === "github") return;
        if (/^[0-9a-f]{40}$/.test(spec.slice(at + 1))) return;
        hits.push(hitOnLine(file, index + 1, "Third-party action is referenced by a mutable tag or branch instead of a commit SHA.", `uses: ${spec.slice(0, at)}@<unpinned>`, "high"));
      });
    }
    return hits;
  }
};

export const serverGithubWriteAllPermissions: StaticValidator = {
  ruleId: "CI-GHA-002",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await workflowFiles(context)) {
      (await readText(context, file)).split("\n").forEach((line, index) => {
        if (!/^\s*permissions:\s*write-all\s*$/.test(line)) return;
        hits.push(hitOnLine(file, index + 1, "GITHUB_TOKEN is granted write-all permissions.", "permissions: write-all", "high"));
      });
    }
    return hits;
  }
};

const headExpression = /ref:\s*\$\{\{[^}]*(?:pull_request\.head|head_ref|head\.sha|head\.ref)|repository:\s*\$\{\{[^}]*pull_request\.head\.repo/;

export const serverGithubPullRequestTarget: StaticValidator = {
  ruleId: "CI-GHA-003",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await workflowFiles(context)) {
      const text = await readText(context, file);
      if (!/\bpull_request_target\b/.test(text)) continue;
      const lines = text.split("\n");
      lines.forEach((line, index) => {
        if (!headExpression.test(line)) return;
        const precedingCheckout = lines.slice(Math.max(0, index - 8), index).some((l) => /uses:\s*actions\/checkout@/.test(l));
        if (!precedingCheckout) return;
        hits.push(hitOnLine(file, index + 1, "pull_request_target workflow checks out pull request head code, which runs with secrets.", "checkout of PR head under pull_request_target", "high"));
      });
    }
    return hits;
  }
};

export const serverGithubSecretEcho: StaticValidator = {
  ruleId: "CI-GHA-005",
  adapter: "server",
  supports: () => true,
  async run(context) {
    const hits: ValidatorHit[] = [];
    for (const file of await workflowFiles(context)) {
      (await readText(context, file)).split("\n").forEach((line, index) => {
        if (!line.includes("${{ secrets.") || !/\b(echo|printf|cat|tee|print)\b/.test(line)) return;
        hits.push(hitOnLine(file, index + 1, "Workflow prints a secret to the job log; value not shown.", "secret written to log", "high"));
      });
    }
    return hits;
  }
};
