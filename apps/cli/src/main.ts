#!/usr/bin/env node
import { resolve, dirname, relative, isAbsolute } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile, symlink, cp, lstat, rm, readlink } from "node:fs/promises";
import { readFile } from "node:fs/promises";
import { assertSafeRef, defaultBase, loadVerification, summarizeVerification, recheckRecord, adapterCapabilityReport, detectRuntimeTools, runApiChecks, standardApiChecks, runWebChecks, runFlutterTests, mapRuntimeResults, type RuntimeResult, checkTestIntegrity, integrityFindings, installIntegration, uninstallIntegration, integrationStatus, agents, type AgentName, type Justification, buildAgentPlan, expectedSchema, scoreFindings } from "@qualityguard/core";
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { loadCache, saveCache, loadContext, draftContext, applyIntentionalDecisions, auditDepths, type AuditDepth } from "@qualityguard/core";
import { auditIdFor, historyFileFor, writeReportBundle, buildReportModel, loadHistory, applyDecisionsAndCompare, appendAudit, recordDecision, policyStatus as policyStatusFn, fileShaOf, type Decision, type TestInventory, type MutationReport } from "@qualityguard/core";
import { buildTestInventory, runMutationTesting, loadAdapters, syncPolicies, defaultFetcher, diffPolicies, policyStatus, recordReview, readJson, writeJson, fingerprintStoreSchema, reviewStoreSchema, planRemediation, applyPlan, rollback, renderDiff, applyEdits, builtinFixers } from "@qualityguard/core";
import { createBoundedReader, scanSettingsOf, memoryUsage, RunPhaseError, type CliResult, type ScanSettings, loadConfig, defaultConfig, validateConfig, ingestAgentFindings, mergeAgentFindings, buildSkillReferences, buildAuditPacks, installGlobal, uninstallGlobal, globalStatus, advanceRun, runModes, type RunMode, applyQualityGate, renderVerifyPack, verdictSchema, verdictStoreSchema, verdictKey, type Verdict, buildCoverageManifest, remainingTopics, mandatoryProviders, loadRules, loadSkills, discoverProject, loadSources, validateReferences, runAudit, renderReport, builtinValidators, type ReportFormat, type TopicDeclaration, type Rule } from "@qualityguard/core";

const frameworkRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const exitCodes = { ok: 0, validation: 1, usage: 2 } as const;

function workspaceDir(target: string): string {
  return resolve(homedir(), ".qualityguard", "workspaces", createHash("sha256").update(target).digest("hex").slice(0, 12));
}

async function scanSettingsFor(target: string, configFlag: string | undefined): Promise<ScanSettings> {
  const projectConfig = resolve(target, "qualityguard.config.yaml");
  const path = configFlag ? resolve(configFlag) : (await lstat(projectConfig).then(() => true, () => false)) ? projectConfig : undefined;
  return scanSettingsOf(path ? await loadConfig(path) : undefined);
}

function resolveReportsDir(flagValue: string | undefined, configured: string, target: string, allowInProject: boolean): string {
  const chosen = flagValue ? resolve(flagValue) : isAbsolute(configured) ? configured : resolve(workspaceDir(target), configured.replace(/^(\.\/)?(\.qualityguard\/)?/, ""));
  const rel = relative(target, chosen);
  const inside = rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
  if (inside && !allowInProject) throw new Error(`Refusing to write reports inside the audited project (${chosen}). Pass --reports-dir outside it, or --allow-reports-in-project.`);
  return chosen;
}

function detectProjectRoot(): string {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return process.cwd();
  }
}

function usage(): number {
  process.stdout.write(
    [
      "qualityguard <command>",
      "",
      "Audit",
      "  audit <path> [--pr [--base <ref>]] [--depth quick|standard|deep|release|incremental] [--full] [--profile <name>]",
      "               [--config <file>] [--context <file>] [--agent-findings <file[,file]>] [--require-coverage] [--batches <n> [--batch <k>]]\n               [--verdicts <file[,file]>] [--verify-pack <file>] [--show-suppressed] [--no-gate] [--runtime-results <file>]",
      "               [--justifications <file>] [--with-tests] [--show-optional] [--max-duration-ms <n>] [--parallel <n>]",
      "               [--usage-file <json>] [--reports-dir <dir>] [--allow-reports-in-project] [--format json|markdown|sarif|html|junit|csv] [--out <dir>] [--fail-on-findings]",
      "  plan <path> [same options]           agent handoff: applicable rules by skill and topic, model tier, signal hits (--pack <dir> writes compact audit packs)",
      "  run [path] [--mode full|security|ux|tests|release|incremental] [--force-audit] [--verifier-unavailable <reason>] [--skip-verification <user instruction>] [--max-age-days <n>] [--base <ref>]\n               one-command audit: rerun the same command until phase is done; prints the next agent task or the final summary",
      "  discover <path> [--format json]",
      "  context init <path>                  draft project-context.yaml (unknown items stay unknown)",
      "  accept <path> <fingerprint> --reason \"...\" [--optional] [--evidence \"...\"]",
      "",
      "Catalog",
      "  rules list | validate | explain <ID>",
      "  skills list | validate | build | install --target <dir> [--copy] | uninstall --target <dir>",
      "  adapters list                        executable vs documentation-only per adapter",
      "  coverage                             rule counts by verification mechanism",
      "  config validate <file>",
      "",
      "Verification",
      "  runtime detect | api <baseUrl> | web <baseUrl> [--project <dir>] | flutter <dir> [--integration]",
      "          [--allow-execute] [--allow-host <h>] [--spec <file>] [--out <file>]",
      "  tests inventory <path> | mutate <path> --cmd \"<test command>\" --allow-execute [--max <n>]",
      "  integrity check <path> [--base <ref>] [--justifications <file>]",
      "  eval score <expected.json> <findings.json>",
      "  policies status | sync [ids...] | diff | coverage | recheck [--sample <n>] | verify <id> --reviewer <name> [--attest]",
      "",
      "Remediation",
      "  fix <path> [--max-risk trivial|low|moderate] [--rule <ID>] [--apply --approve]   (dry-run by default)",
      "  rollback <path> <change-record.json>",
      "",
      "Integrations",
      "  integrate <claude-code|codex|cursor|github-copilot|generic> --target <repo> [--copy] [--skills-dir <d>] [--dry-run] [--uninstall]",
      "  integrate status --target <repo>",
      "  update --target <repo>               refresh every recorded integration to this version",
      "",
      "Global",
      "  global install | update | status | uninstall [--dry-run]   one orchestration skill for Claude Code and Codex plus the global qualityguard command",
      "",
      "  doctor | version",
      ""
    ].join("\n")
  );
  return exitCodes.usage;
}

async function ingestAgentFiles(files: string, rules: readonly Rule[], target: string) {
  const merged: Awaited<ReturnType<typeof ingestAgentFindings>> = { results: [], accepted: [], downgraded: [], rejected: [], topics: [] };
  for (const file of files.split(",").filter(Boolean)) {
    const one = await ingestAgentFindings(JSON.parse(await readFile(resolve(file), "utf8")), rules, target);
    merged.results.push(...one.results);
    merged.accepted.push(...one.accepted);
    merged.downgraded.push(...one.downgraded);
    merged.rejected.push(...one.rejected);
    merged.topics.push(...one.topics);
  }
  return merged;
}

async function main(argv: string[]): Promise<number> {
  const [group, action, arg] = argv;
  if (group === "rules") {
    const loaded = await loadRules(resolve(frameworkRoot, "rules"));
    const { rules } = loaded;
    const { sources, errors: sourceErrors } = await loadSources(resolve(frameworkRoot, "registries/sources"));
    const errors = [...loaded.errors, ...sourceErrors, ...validateReferences(rules, sources)];
    const validated = new Set(builtinValidators.map((v) => v.ruleId));
    for (const r of rules) {
      if (r.implementationStatus === "static-validator" && !validated.has(r.id)) errors.push(`${r.id}: claims a static validator but none is registered`);
      if (r.implementationStatus !== "static-validator" && validated.has(r.id)) errors.push(`${r.id}: has a registered validator but status is ${r.implementationStatus}`);
    }
    if (action === "validate") {
      if (errors.length > 0) {
        process.stderr.write(errors.join("\n") + "\n");
        return exitCodes.validation;
      }
      process.stdout.write(`${rules.length} rules valid\n`);
      return exitCodes.ok;
    }
    if (action === "list") {
      for (const r of rules) process.stdout.write(`${r.id}\t${r.severity}\t${r.classification}\t${r.implementationStatus}\t${r.title}\n`);
      return exitCodes.ok;
    }
    if (action === "explain" && arg) {
      const rule = rules.find((r) => r.id === arg);
      if (!rule) {
        process.stderr.write(`Unknown rule ${arg}\n`);
        return exitCodes.validation;
      }
      process.stdout.write(JSON.stringify(rule, null, 2) + "\n");
      return exitCodes.ok;
    }
    return usage();
  }
  if (group === "skills") {
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const { skills, errors } = await loadSkills(resolve(frameworkRoot, "skills"), rules);
    if (action === "validate") {
      if (errors.length > 0) {
        process.stderr.write(errors.join("\n") + "\n");
        return exitCodes.validation;
      }
      process.stdout.write(`${skills.length} skills valid\n`);
      return exitCodes.ok;
    }
    if (action === "install" || action === "uninstall") {
      const flag = argv.indexOf("--target");
      const targetArg = flag >= 0 ? argv[flag + 1] : undefined;
      if (!targetArg) return usage();
      if (errors.length > 0) {
        process.stderr.write("Refusing to install invalid skills:\n" + errors.join("\n") + "\n");
        return exitCodes.validation;
      }
      const targetDir = resolve(targetArg);
      await mkdir(targetDir, { recursive: true });
      let changed = 0;
      for (const s of skills) {
        const dest = resolve(targetDir, s.name);
        const existing = await lstat(dest).catch(() => undefined);
        const ours = existing?.isSymbolicLink() ? (await readlink(dest)) === s.path : false;
        if (action === "uninstall") {
          if (ours) {
            await rm(dest);
            changed += 1;
          }
          continue;
        }
        if (existing && !ours) {
          process.stderr.write(`Skipping ${s.name}: ${dest} exists and is not a QualityGuard link\n`);
          continue;
        }
        if (ours) await rm(dest);
        if (argv.includes("--copy")) await cp(s.path, dest, { recursive: true });
        else await symlink(s.path, dest, "dir");
        changed += 1;
      }
      process.stdout.write(`${action}ed ${changed} skills in ${targetDir}\n`);
      return exitCodes.ok;
    }
    if (action === "build") {
      if (errors.length > 0) {
        process.stderr.write(errors.join("\n") + "\n");
        return exitCodes.validation;
      }
      const count = await buildSkillReferences(skills, rules);
      process.stdout.write(`built references for ${count} skills\n`);
      return exitCodes.ok;
    }
    if (action === "list") {
      for (const s of skills) process.stdout.write(`${s.name}\t${s.rules.length} rules\n`);
      return exitCodes.ok;
    }
    return usage();
  }
  if (group === "coverage") {
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const { sources } = await loadSources(resolve(frameworkRoot, "registries/sources"));
    const { skills } = await loadSkills(resolve(frameworkRoot, "skills"), rules);
    const tally = (pick: (r: (typeof rules)[number]) => string) => {
      const out: Record<string, number> = {};
      for (const r of rules) out[pick(r)] = (out[pick(r)] ?? 0) + 1;
      return out;
    };
    const executable = new Set(builtinValidators.map((v) => v.ruleId));
    const evalFile = await readFile(resolve(frameworkRoot, "registries/evaluation.json"), "utf8").then((x) => JSON.parse(x) as { inspectedRules?: string[]; aggregate?: Record<string, number> }, () => undefined);
    const inspected = new Set(evalFile?.inspectedRules ?? []);
    const verification = await loadVerification(resolve(frameworkRoot, "registries/verification.json"));
    const storeRules = rules.filter((r) => /^(APL|GPL)-/.test(r.id)).map((r) => r.id);
    const store = summarizeVerification(verification, storeRules, new Set());
    const aiRules = rules.filter((r) => r.implementationStatus === "ai-instructed");
    const result = {
      skills: skills.length,
      rules: rules.length,
      deterministic: { validators: builtinValidators.length, rulesCovered: executable.size, byParsing: builtinValidators.reduce<Record<string, number>>((acc, v) => ({ ...acc, [v.parsing ?? "pattern"]: (acc[v.parsing ?? "pattern"] ?? 0) + 1 }), {}) },
      aiAssisted: { rulesWithInstructions: aiRules.length, runtimeModeRules: aiRules.filter((r) => r.audit?.mode === "runtime").length, inspectedInFixtureEvaluation: aiRules.filter((r) => inspected.has(r.id)).length, evaluationAggregate: evalFile?.aggregate ?? null },
      manualOnly: rules.filter((r) => r.implementationStatus === "manual-only").length,
      unimplemented: rules.filter((r) => r.implementationStatus === "specified").length,
      byClassification: tally((r) => r.classification),
      sources: { total: sources.length, withVerifiedOn: sources.filter((s) => s.verifiedOn).length },
      storePolicyVerification: { records: store.records, byStatus: store.byStatus, rulesFullyVerified: store.rulesFullyVerified, rulesPartial: store.rulesPartial, humanReviewed: store.humanReviewed }
    };
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    return exitCodes.ok;
  }
  if (group === "discover" && action) {
    const manifest = await discoverProject(resolve(action), await scanSettingsFor(resolve(action), argv.includes("--config") ? argv[argv.indexOf("--config") + 1] : undefined));
    if (argv.includes("--format") && argv[argv.indexOf("--format") + 1] === "json") {
      process.stdout.write(JSON.stringify(manifest, null, 2) + "\n");
    } else {
      for (const d of manifest.detections) process.stdout.write(`${d.technology}\t${d.confidence}\t${d.evidence.join("; ")}\n`);
    }
    return exitCodes.ok;
  }
  if (group === "context" && action === "init" && arg) {
    const target = resolve(arg);
    const manifest = await discoverProject(target, await scanSettingsFor(target, argv.includes("--config") ? argv[argv.indexOf("--config") + 1] : undefined));
    process.stdout.write(draftContext(manifest, target.split("/").pop() ?? "project"));
    return exitCodes.ok;
  }
  if (group === "accept" && action && arg) {
    const flag = (name: string) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const reason = flag("--reason");
    if (!reason) return usage();
    const target = resolve(action);
    const config = flag("--config") ? await loadConfig(resolve(flag("--config") as string)) : defaultConfig();
    const reportsDir = resolveReportsDir(flag("--reports-dir"), config.reporting.outputDirectory, target, argv.includes("--allow-reports-in-project"));
    const historyPath = historyFileFor(reportsDir, target);
    const history = await loadHistory(historyPath);
    const last = history.audits.at(-1)?.findings.find((f) => f.fingerprint === arg);
    if (!last) {
      process.stderr.write(`Unknown finding ${arg}; run an audit first\n`);
      return exitCodes.validation;
    }
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const mandatory = new Set(rules.filter((r) => r.classification === "mandatory").map((r) => r.id));
    const sha = await fileShaOf(target, last.file);
    const evidence = flag("--evidence");
    const decision: Decision = { fingerprint: arg, ruleId: last.ruleId, kind: argv.includes("--optional") ? "optional" : "accepted", reason, decidedOn: new Date().toISOString().slice(0, 10), ...(sha ? { fileSha: sha } : {}), ...(evidence ? { approvalEvidence: evidence } : {}) };
    const result = recordDecision(history, decision, mandatory);
    if (result.error) {
      process.stderr.write(result.error + "\n");
      return exitCodes.validation;
    }
    await writeFile(historyPath, JSON.stringify(result.history, null, 2));
    process.stdout.write(`recorded ${decision.kind} decision for ${arg}\n`);
    return exitCodes.ok;
  }
  if (group === "tests" && action === "inventory" && arg) {
    process.stdout.write(JSON.stringify(await buildTestInventory(resolve(arg), await scanSettingsFor(resolve(arg), argv.includes("--config") ? argv[argv.indexOf("--config") + 1] : undefined)), null, 2) + "\n");
    return exitCodes.ok;
  }
  if (group === "tests" && action === "mutate" && arg) {
    const ci = argv.indexOf("--cmd");
    const command = ci >= 0 ? argv[ci + 1] : undefined;
    if (!command) return usage();
    const mi = argv.indexOf("--max");
    const report = await runMutationTesting({ target: resolve(arg), scan: await scanSettingsFor(resolve(arg), argv.includes("--config") ? argv[argv.indexOf("--config") + 1] : undefined), command, allowExecute: argv.includes("--allow-execute"), ...(mi >= 0 ? { maxMutants: Number(argv[mi + 1]) } : {}) });
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    return exitCodes.ok;
  }
  if (group === "eval" && action === "score" && arg) {
    const findingsFile = argv[3];
    if (!findingsFile) return usage();
    const expected = expectedSchema.parse(JSON.parse(await readFile(resolve(arg), "utf8")));
    const raw = JSON.parse(await readFile(resolve(findingsFile), "utf8")) as unknown;
    const rawList = (Array.isArray(raw) ? raw : (raw as { findings?: unknown[] }).findings ?? []) as Array<{ ruleId: string; file?: string; line?: number; state?: string; location?: { file: string; line?: number } }>;
    const list = rawList.map((f) => ({ ruleId: f.ruleId, state: f.state, file: f.file ?? f.location?.file, line: f.line ?? f.location?.line } as { ruleId: string; file?: string; line?: number; state?: string }));
    process.stdout.write(JSON.stringify(scoreFindings(expected, list), null, 2) + "\n");
    return exitCodes.ok;
  }
  if (group === "integrity" && action === "check" && arg) {
    const bi = argv.indexOf("--base");
    const ji = argv.indexOf("--justifications");
    const justifications = ji >= 0 ? (JSON.parse(await readFile(resolve(argv[ji + 1] as string), "utf8")) as Justification[]) : [];
    const report = await checkTestIntegrity(resolve(arg), bi >= 0 ? (argv[bi + 1] as string) : "HEAD", justifications);
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    return report.unjustified > 0 ? exitCodes.validation : exitCodes.ok;
  }
  if (group === "integrate" || group === "update") {
    const flag = (name: string) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const targetFlag = flag("--target");
    if (!targetFlag) return usage();
    const target = resolve(targetFlag);
    if (group === "integrate" && action === "status") {
      for (const s of await integrationStatus(frameworkRoot, target)) process.stdout.write(`${s.agent}\t${s.version}\t${s.current ? "current" : "outdated: run qualityguard update"}\t${s.skills} skills\n`);
      return exitCodes.ok;
    }
    const dryRun = argv.includes("--dry-run");
    const agentsToDo = group === "update" ? (await integrationStatus(frameworkRoot, target)).map((s) => s.agent) : [action as AgentName];
    if (group === "integrate" && !(agents as readonly string[]).includes(action ?? "")) return usage();
    for (const agent of agentsToDo) {
      const skillsDirFlag = flag("--skills-dir");
      const result = argv.includes("--uninstall")
        ? await uninstallIntegration({ frameworkRoot, target, agent, dryRun })
        : await installIntegration({ frameworkRoot, target, agent, copy: argv.includes("--copy"), dryRun, ...(skillsDirFlag ? { skillsDir: skillsDirFlag } : {}) });
      for (const a of result.actions) process.stdout.write(`[${agent}] ${a}\n`);
    }
    if (agentsToDo.length === 0) process.stdout.write("no recorded integrations to update\n");
    return exitCodes.ok;
  }
  if (group === "version") {
    process.stdout.write((await readFile(resolve(frameworkRoot, "VERSION"), "utf8")).trim() + "\n");
    return exitCodes.ok;
  }
  if (group === "doctor") {
    const checks: Array<[string, boolean, string]> = [];
    const major = Number(process.versions.node.split(".")[0]);
    checks.push(["node >= 22", major >= 22, process.version]);
    const loaded = await loadRules(resolve(frameworkRoot, "rules"));
    const { sources, errors: sourceErrors } = await loadSources(resolve(frameworkRoot, "registries/sources"));
    checks.push(["rules valid", loaded.errors.length === 0 && sourceErrors.length === 0, `${loaded.rules.length} rules, ${sources.length} sources`]);
    const sk = await loadSkills(resolve(frameworkRoot, "skills"), loaded.rules);
    checks.push(["skills valid", sk.errors.length === 0, `${sk.skills.length} skills`]);
    let git = true;
    try {
      execFileSync("git", ["--version"], { stdio: "ignore" });
    } catch {
      git = false;
    }
    checks.push(["git available (incremental, PR audit, integrity)", git, git ? "ok" : "missing: incremental and PR audits fall back or skip"]);
    for (const [name, ok, detail] of checks) process.stdout.write(`${ok ? "ok  " : "FAIL"} ${name}: ${detail}\n`);
    return checks.some(([n, ok]) => !ok && n !== "git available (incremental, PR audit, integrity)") ? exitCodes.validation : exitCodes.ok;
  }
  if (group === "runtime") {
    const flag = (name: string) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const allowExecute = argv.includes("--allow-execute");
    if (action === "detect") {
      for (const tool of await detectRuntimeTools()) process.stdout.write(`${tool.name}\t${tool.available ? tool.version ?? "available" : "missing"}\n`);
      return exitCodes.ok;
    }
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    let results: RuntimeResult[] = [];
    if ((action === "api" || action === "web") && arg) {
      const baseUrl = arg;
      const hosts = flag("--allow-host") ? [flag("--allow-host") as string] : undefined;
      results = action === "api"
        ? await runApiChecks({ baseUrl, allowExecute, ...(hosts ? { allowHosts: hosts } : {}), checks: flag("--spec") ? (JSON.parse(await readFile(resolve(flag("--spec") as string), "utf8")) as Parameters<typeof runApiChecks>[0]["checks"]) : standardApiChecks() })
        : await runWebChecks({ baseUrl, allowExecute, ...(hosts ? { allowHosts: hosts } : {}), ...(flag("--project") ? { projectDir: resolve(flag("--project") as string) } : {}) });
    } else if (action === "flutter" && arg) {
      results = await runFlutterTests({ projectDir: resolve(arg), allowExecute, integration: argv.includes("--integration") });
    } else return usage();
    const mapped = mapRuntimeResults(results, rules);
    const out = flag("--out");
    const payload = JSON.stringify({ results, agentResults: mapped }, null, 2) + "\n";
    if (out) await writeFile(resolve(out), payload);
    else process.stdout.write(payload);
    if (!allowExecute) process.stderr.write("runtime checks are gated: pass --allow-execute to run them (only against localhost or --allow-host)\n");
    return results.some((r) => r.state === "FAIL") ? exitCodes.validation : exitCodes.ok;
  }
  if (group === "adapters" && action === "list") {
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const { adapters, errors } = await loadAdapters(resolve(frameworkRoot, "adapters"), new Set(builtinValidators.map((v) => v.ruleId)), { validators: builtinValidators, rules });
    for (const c of adapterCapabilityReport(adapters, builtinValidators, rules)) process.stdout.write(`${c.name}\t${c.kind}\t${c.documentationOnly ? "documentation-only" : "executable"}\tvalidators:${c.executableValidators}\tparsing:${c.parsing}\n`);
    if (errors.length > 0) {
      process.stderr.write(errors.join("\n") + "\n");
      return exitCodes.validation;
    }
    return exitCodes.ok;
  }
  if (group === "policies") {
    const fpPath = resolve(frameworkRoot, "registries/fingerprints.json");
    const reviewPath = resolve(frameworkRoot, "registries/reviews.json");
    const { sources } = await loadSources(resolve(frameworkRoot, "registries/sources"));
    const store = await readJson(fpPath, fingerprintStoreSchema, {});
    const reviews = await readJson(reviewPath, reviewStoreSchema, {});
    if (action === "sync") {
      const only = argv.slice(2).filter((a) => !a.startsWith("--"));
      const next = await syncPolicies(sources, store, defaultFetcher, new Date(), only.length > 0 ? only : undefined);
      await writeJson(fpPath, next);
      for (const [id, e] of Object.entries(next)) {
        const last = e.history.at(-1);
        process.stdout.write(`${id}\t${last?.status}\t${last?.httpStatus ?? ""}\ttext:${last?.textChars ?? ""}\t${last?.likelyScriptRendered ? "script-rendered" : ""}\n`);
      }
      return exitCodes.ok;
    }
    if (action === "diff") {
      for (const d of diffPolicies(store)) process.stdout.write(`${d.sourceId}\t${d.change}\n`);
      return exitCodes.ok;
    }
    if (action === "status") {
      for (const r of policyStatus(sources, store, reviews, new Date(), 90)) process.stdout.write(`${r.sourceId}\t${r.state}\t${r.detail}\n`);
      return exitCodes.ok;
    }
    if (action === "coverage") {
      const records = await loadVerification(resolve(frameworkRoot, "registries/verification.json"));
      const { rules: storeRules } = await loadRules(resolve(frameworkRoot, "rules"));
      const summary = summarizeVerification(records, storeRules.filter((r) => /^(APL|GPL)-/.test(r.id)).map((r) => r.id), new Set(Object.keys(reviews)));
      process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
      return exitCodes.ok;
    }
    if (action === "recheck") {
      const records = await loadVerification(resolve(frameworkRoot, "registries/verification.json"));
      const ni = argv.indexOf("--sample");
      const n = ni >= 0 ? Number(argv[ni + 1]) : records.length;
      const seen = new Set<string>();
      const picked = records.filter((r) => r.status === "source-verified" && !seen.has(r.url) && (seen.add(r.url), true)).slice(0, n);
      let missing = 0;
      for (const r of picked) {
        const res = await recheckRecord(r, defaultFetcher);
        if (res.outcome !== "excerpt-found") missing += 1;
        process.stdout.write(`${res.outcome}\t${r.sourceId}\t${r.url}\n`);
      }
      return missing > 0 ? exitCodes.validation : exitCodes.ok;
    }
    if (action === "verify" && arg) {
      const ri = argv.indexOf("--reviewer");
      const reviewer = ri >= 0 ? argv[ri + 1] : undefined;
      if (!reviewer) return usage();
      await writeJson(reviewPath, recordReview(store, reviews, arg, reviewer, new Date(), argv.includes("--attest")));
      process.stdout.write(`recorded review of ${arg} by ${reviewer}\n`);
      return exitCodes.ok;
    }
    return usage();
  }
  if (group === "fix" && action) {
    const flag = (name: string) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const target = resolve(action);
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const report = await runAudit({ frameworkRoot, target });
    const read = (f: string) => readFile(resolve(target, f), "utf8");
    const ruleFlag = flag("--rule");
    const items = await planRemediation(report.findings, rules, builtinFixers, read, { maxRisk: (flag("--max-risk") ?? "low") as "low", ...(ruleFlag ? { ruleIds: [ruleFlag] } : {}), approved: argv.includes("--approve") });
    const apply = argv.includes("--apply") && argv.includes("--approve");
    if (argv.includes("--apply") && !apply) process.stderr.write("--apply requires --approve; running as dry-run\n");
    for (const item of items) {
      process.stdout.write(`${item.finding.ruleId}\t${item.decision}\t${item.reason}\n`);
      if (item.proposal) {
        const before = await read(item.proposal.file);
        process.stdout.write(renderDiff(item.proposal.file, before, applyEdits(before, item.proposal.edits)));
      }
    }
    if (apply) {
      const record = await applyPlan(target, items, new Date());
      try {
        const guard = await checkTestIntegrity(target, "HEAD");
        const bad = guard.violations.filter((v) => !v.justified);
        if (bad.length > 0) {
          await rollback(target, resolve(target, ".qualityguard/changes", `${record.id}.json`));
          process.stderr.write(`remediation rolled back: test integrity violations (${bad.map((b) => b.kind).join(", ")})\n`);
          return exitCodes.validation;
        }
      } catch {
        void 0;
      }
      const after = await runAudit({ frameworkRoot, target, depth: "incremental", changedFiles: record.files.map((f) => f.file) });
      const remaining = new Set(after.findings.map((f) => f.fingerprint));
      const unresolved = items.filter((i) => i.decision === "propose" && remaining.has(i.finding.fingerprint)).length;
      process.stdout.write(`applied changes to ${record.files.length} file(s); record .qualityguard/changes/${record.id}.json; findings still present after fix: ${unresolved}\n`);
    }
    return exitCodes.ok;
  }
  if (group === "rollback" && action && arg) {
    const result = await rollback(resolve(action), resolve(arg));
    process.stdout.write(`restored: ${result.restored.join(", ") || "-"}\nskipped (modified since): ${result.skipped.join(", ") || "-"}\n`);
    return exitCodes.ok;
  }
  if (group === "config" && action === "validate" && arg) {
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const config = await loadConfig(resolve(arg));
    const errors = validateConfig(config, rules, new Date());
    if (errors.length > 0) {
      process.stderr.write(errors.join("\n") + "\n");
      return exitCodes.validation;
    }
    process.stdout.write("config valid\n");
    return exitCodes.ok;
  }
  if (group === "global") {
    const opts = { frameworkRoot, home: process.env.HOME ? resolve(process.env.HOME) : homedir(), dryRun: argv.includes("--dry-run") };
    if (action === "status") {
      const status = await globalStatus(opts);
      process.stdout.write(JSON.stringify(status, null, 2) + "\n");
      return status.installed && status.problems.length === 0 && status.current ? exitCodes.ok : exitCodes.validation;
    }
    if (action === "install" || action === "update" || action === "uninstall") {
      const result = action === "uninstall" ? await uninstallGlobal(opts) : await installGlobal(opts);
      for (const a of result.actions) process.stdout.write(`${a}\n`);
      for (const p of result.problems) process.stderr.write(`${p}\n`);
      return result.problems.some((p) => !p.startsWith("kept ") && !p.includes("not on PATH")) ? exitCodes.validation : exitCodes.ok;
    }
    return usage();
  }
  if (group === "run" && (!action || action.startsWith("--"))) argv.splice(1, 0, detectProjectRoot());
  if (group === "run" && argv[1]) {
    const flag = (name: string) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const mode = (flag("--mode") ?? "full") as RunMode;
    const action = argv[1] as string;
    if (!(runModes as readonly string[]).includes(mode)) return usage();
    const target = resolve(action);
    const projectConfig = resolve(target, "qualityguard.config.yaml");
    const configPath = flag("--config") ?? ((await lstat(projectConfig).then(() => true, () => false)) ? projectConfig : undefined);
    const config = configPath ? await loadConfig(resolve(configPath)) : defaultConfig();
    const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
    const frameworkVersion = (await readFile(resolve(frameworkRoot, "VERSION"), "utf8")).trim();
    const cliPath = fileURLToPath(import.meta.url);
    const passthrough = [...(configPath ? ["--config", resolve(configPath)] : []), ...(flag("--context") ? ["--context", resolve(flag("--context") as string)] : []), ...(flag("--reports-dir") ? ["--reports-dir", resolve(flag("--reports-dir") as string)] : [])];
    const reasonOf = (name: string) => {
      const value = flag(name);
      return value && !value.startsWith("--") && value.trim().length >= 5 ? value.trim() : undefined;
    };
    if (argv.includes("--verifier-unavailable") && !reasonOf("--verifier-unavailable")) {
      process.stderr.write("--verifier-unavailable needs a reason of at least 5 characters, for example: --verifier-unavailable \"no subagent or stronger model available\"\n");
      return exitCodes.usage;
    }
    if (argv.includes("--skip-verification") && !reasonOf("--skip-verification")) {
      process.stderr.write("--skip-verification needs the user's explicit instruction as its argument and must not be set by the agent on its own\n");
      return exitCodes.usage;
    }
    const skipText = reasonOf("--skip-verification");
    const unavailableText = reasonOf("--verifier-unavailable");
    const verifier = skipText ? { kind: "user-skipped" as const, authorization: skipText } : unavailableText ? { kind: "unavailable" as const, reason: unavailableText } : { kind: "expected" as const };
    const runDirPath = resolve(workspaceDir(target), "runs", mode);
    let step;
    try {
      step = await advanceRun({
        frameworkRoot,
        target,
        mode,
        rules,
        frameworkVersion,
        runDir: resolve(workspaceDir(target), "runs", mode),
        force: argv.includes("--force-audit"),
        verifier,
        config,
        ...(flag("--max-age-days") ? { maxAgeDays: Number(flag("--max-age-days")) } : {}),
        routing: config.audit.modelRouting,
        ...(flag("--base") ? { base: flag("--base") as string } : {}),
        cli: async (args) => {
          return new Promise<CliResult>((done, fail) => {
            execFile(process.execPath, [cliPath, ...args, ...passthrough], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }, (error, stdout, stderr) => {
              if (!error) return done({ stdout, stderr, code: 0, signal: null });
              const failure = error as NodeJS.ErrnoException & { code?: number | string; signal?: string | null };
              if (typeof failure.code === "string" && failure.code !== "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") return fail(error);
              done({ stdout, stderr: failure.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" ? `${stderr}\nchild output exceeded the maximum buffer` : stderr, code: typeof failure.code === "number" ? failure.code : 1, signal: failure.signal ?? null });
            });
          });
        }
      });
    } catch (error) {
      if (!(error instanceof RunPhaseError)) throw error;
      const failure = { status: "failed", failedPhase: error.phase, kind: error.kind, message: error.message, diagnostics: error.diagnostics, completed: false, failedAt: new Date().toISOString() };
      await mkdir(runDirPath, { recursive: true });
      await writeFile(resolve(runDirPath, "failure.json"), JSON.stringify(failure, null, 2));
      process.stdout.write(JSON.stringify(failure, null, 2) + "\n");
      process.stderr.write(`${error.message}\n`);
      return 3;
    }
    process.stdout.write(JSON.stringify(step, null, 2) + "\n");
    return exitCodes.ok;
  }
  if ((group === "audit" || group === "plan") && action) {
    const flag = (name: string) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const format = (flag("--format") ?? "markdown") as ReportFormat;
    if (!["json", "markdown", "sarif", "html", "junit", "csv"].includes(format)) return usage();
    const configPath = flag("--config");
    const config = configPath ? await loadConfig(resolve(configPath)) : defaultConfig();
    const profile = flag("--profile");
    const targetAbs = resolve(action);
    const reportsDirEarly = resolveReportsDir(flag("--reports-dir"), config.reporting.outputDirectory, targetAbs, argv.includes("--allow-reports-in-project"));
    const context = await loadContext(resolve(flag("--context") ?? resolve(targetAbs, "project-context.yaml")));
    const depthFlag = (flag("--depth") ?? (argv.includes("--incremental") || argv.includes("--pr") ? "incremental" : context.auditPreferences.depth)) as AuditDepth;
    if (!auditDepths.includes(depthFlag)) return usage();
    let changedFiles: string[] | undefined;
    if (depthFlag === "incremental") {
      try {
        const base = assertSafeRef(flag("--base") ?? "HEAD");
        const out = (args: string[]) => execFileSync("git", ["-C", targetAbs, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\n").filter(Boolean);
        changedFiles = [...new Set([...out(["-c", "core.quotepath=false", "diff", "--name-only", "--no-renames", "--relative", base, "--"]), ...out(["-c", "core.quotepath=false", "ls-files", "--others", "--exclude-standard"])])];
      } catch {
        process.stderr.write("incremental depth needs a git repository; falling back to the full file set\n");
      }
    }
    const frameworkVersion = (await readFile(resolve(frameworkRoot, "VERSION"), "utf8")).trim();
    const cachePath = resolve(reportsDirEarly, `cache-${createHash("sha256").update(targetAbs).digest("hex").slice(0, 10)}.json`);
    const cache = await loadCache(cachePath, frameworkVersion);
    const usageFile = flag("--usage-file");
    const usageData = usageFile ? (JSON.parse(await readFile(resolve(usageFile), "utf8")) as { aiMs?: number; tokens?: number; requests?: number; costUsd?: number }) : undefined;
    const maxMs = flag("--max-duration-ms");
    const parallel = flag("--parallel");
    let report = await runAudit({ frameworkRoot, target: targetAbs, registryCacheFile: resolve(reportsDirEarly, "registry-cache.json"), config, profiles: profile ? [profile] : [], depth: depthFlag, ...(changedFiles ? { changedFiles } : {}), cache, fullAudit: argv.includes("--full"), budget: { ...(maxMs ? { maxDurationMs: Number(maxMs) } : {}), ...(parallel ? { maxParallel: Number(parallel) } : {}) }, ...(usageData ? { usage: usageData } : {}) });
    await saveCache(cachePath, cache);
    const planReader = createBoundedReader(report.target, scanSettingsOf(config).limits);
    const readSource = (f: string): Promise<string> => planReader.read(f);
    const planStarted = Date.now();
    if (group === "plan") {
      const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
      const { skills } = await loadSkills(resolve(frameworkRoot, "skills"), rules);
      const priorFiles = flag("--agent-findings");
      let onlyTopics: Set<string> | undefined;
      if (priorFiles) {
        const prior = await ingestAgentFiles(priorFiles, rules, report.target);
        report = mergeAgentFindings(report, [...prior.accepted, ...prior.downgraded], prior.results);
        const manifest = await buildCoverageManifest(report, skills, rules, prior.topics, readSource);
        onlyTopics = remainingTopics(manifest);
        process.stderr.write(`follow-up plan: ${onlyTopics.size} topic(s) with unresolved project signals\n`);
      }
      const batches = Number(flag("--batches") ?? "1");
      const plan = await buildAgentPlan(report, skills, rules, config.audit.modelRouting, config.audit.maxAiRequests, readSource, { ...(onlyTopics ? { onlyTopics } : {}), batches: Number.isInteger(batches) && batches > 0 ? batches : 1 });
      if (report.resources) plan.resources = { ...report.resources, io: { ...report.resources.io, planningBytesRead: planReader.stats().bytesRead }, memory: memoryUsage(), planningMs: Date.now() - planStarted };
      const batchFlag = flag("--batch");
      if (batchFlag !== undefined) {
        const keep = new Set(plan.queue.filter((q) => q.batch === Number(batchFlag)).map((q) => q.topic));
        plan.queue = plan.queue.filter((q) => keep.has(q.topic));
        plan.skills = plan.skills.map((sk) => ({ ...sk, topics: sk.topics.filter((t) => keep.has(t.topic)) })).filter((sk) => sk.topics.length > 0);
        plan.pendingRules = plan.skills.reduce((n, sk) => n + sk.topics.reduce((m, t) => m + t.rules.length, 0), 0);
      }
      const packDir = flag("--pack");
      if (packDir) {
        const dir = resolve(packDir);
        await mkdir(dir, { recursive: true });
        for (const pack of buildAuditPacks(plan, rules)) {
          const name = resolve(dir, `pack-b${pack.batch}-p${pack.part}.md`);
          await writeFile(name, pack.text);
          process.stdout.write(`${name}\t${pack.topics.length} topic(s)\t${pack.text.length} chars\n`);
        }
        return exitCodes.ok;
      }
      process.stdout.write(JSON.stringify(plan, null, 2) + "\n");
      return exitCodes.ok;
    }
    const isPr = argv.includes("--pr");
    if (isPr || depthFlag === "release") {
      try {
        const { rules: intRules } = await loadRules(resolve(frameworkRoot, "rules"));
        const picked = flag("--base") ? { base: assertSafeRef(flag("--base") as string), mergeBase: true } : await defaultBase(report.target);
        const base = picked.base;
        if (!picked.mergeBase) process.stderr.write("no --base and no merge-base found: the integrity check covers only uncommitted changes against HEAD\n");
        const justFile = flag("--justifications");
        const justifications = justFile ? (JSON.parse(await readFile(resolve(justFile), "utf8")) as Justification[]) : [];
        const integrity = await checkTestIntegrity(report.target, base, justifications);
        const covered = ["TQA-INT-001", "TQA-INT-002", "TQA-INT-003", "TQA-INT-004", "TQA-INT-005", "TQA-INT-006", "TQA-INT-007", "TQA-INT-008"];
        const failing = new Set(integrity.violations.filter((v) => !v.justified).map((v) => v.ruleId as string));
        const passResults = covered.filter((id) => !failing.has(id)).map((id) => ({ ruleId: id, state: "PASS" as const, reason: `diff against ${base} shows no violation (deterministic diff analysis; ${integrity.changedTestFiles.length} test file(s) changed)`, source: "validator" as const }));
        report = mergeAgentFindings(report, integrityFindings(integrity, intRules), passResults);
        if (integrity.violations.some((v) => v.justified)) process.stderr.write(`${integrity.violations.filter((v) => v.justified).length} justified test-integrity change(s) stay visible in the report\n`);
      } catch {
        process.stderr.write("test integrity check skipped: not a git repository\n");
      }
    }
    const runtimeFile = flag("--runtime-results");
    if (runtimeFile) {
      const parsed = JSON.parse(await readFile(resolve(runtimeFile), "utf8")) as { agentResults: Array<{ ruleId: string; state: "PASS" | "NOT_APPLICABLE" | "ACCEPTED" | "UNVERIFIED" | "NEEDS_RUNTIME_TEST" | "NEEDS_MANUAL_REVIEW"; reason: string }> };
      const needsRuntime = new Set(report.results.filter((r) => r.state === "NEEDS_RUNTIME_TEST").map((r) => r.ruleId));
      const accepted = parsed.agentResults.filter((r) => r.state !== "PASS" || needsRuntime.has(r.ruleId));
      if (accepted.length !== parsed.agentResults.length) process.stderr.write(`ignored ${parsed.agentResults.length - accepted.length} runtime PASS result(s) for rules that are not awaiting a runtime test\n`);
      report = mergeAgentFindings(report, [], accepted.map((r) => ({ ...r, source: "validator" as const })));
    }
    const agentFile = flag("--agent-findings");
    let agentTopics: TopicDeclaration[] = [];
    if (agentFile) {
      const { rules } = await loadRules(resolve(frameworkRoot, "rules"));
      const ingested = await ingestAgentFiles(agentFile, rules, report.target);
      for (const r of ingested.rejected) process.stderr.write(`rejected finding ${r.index}: ${r.reason}\n`);
      report = mergeAgentFindings(report, [...ingested.accepted, ...ingested.downgraded], ingested.results);
      agentTopics = ingested.topics;
    }
    const { rules: coverageRules } = await loadRules(resolve(frameworkRoot, "rules"));
    const { skills: coverageSkills } = await loadSkills(resolve(frameworkRoot, "skills"), coverageRules);
    const coverage = await buildCoverageManifest(report, coverageSkills, coverageRules, agentTopics, readSource);
    report = { ...report, coverage, ...(report.resources ? { resources: { ...report.resources, io: { ...report.resources.io, planningBytesRead: planReader.stats().bytesRead }, memory: memoryUsage(), ...(flag("--planning-ms") ? { planningMs: Number(flag("--planning-ms")) } : {}) } } : {}) };
    if (agentFile) process.stderr.write(`coverage: ${coverage.totals.complete}/${coverage.totals.applicableTopics} topics complete, ${coverage.totals.followUpTopics} with unresolved project signals${coverage.silentOmissions.length ? ` (${coverage.silentOmissions.slice(0, 8).join(", ")}${coverage.silentOmissions.length > 8 ? ", ..." : ""})` : ""}\n`);
    const { rules: allRules } = await loadRules(resolve(frameworkRoot, "rules"));
    const { sources: allSources } = await loadSources(resolve(frameworkRoot, "registries/sources"));
    const mandatory = new Set(allRules.filter((r) => r.classification === "mandatory").map((r) => r.id));
    const now = new Date();
    const reportsDir = reportsDirEarly;
    if (!argv.includes("--no-gate")) {
      const storePath = resolve(reportsDir, `verdicts-${createHash("sha256").update(targetAbs).digest("hex").slice(0, 10)}.json`);
      const store = await readJson(storePath, verdictStoreSchema, {});
      const fresh = new Map<string, Verdict>();
      for (const file of (flag("--verdicts") ?? "").split(",").filter(Boolean)) {
        const parsed = JSON.parse(await readFile(resolve(file), "utf8")) as unknown[];
        for (const [index, entry] of (Array.isArray(parsed) ? parsed : []).entries()) {
          const verdict = verdictSchema.safeParse(entry);
          if (verdict.success) fresh.set(verdict.data.fingerprint, verdict.data);
          else process.stderr.write(`rejected verdict ${index} in ${file}\n`);
        }
      }
      const known = new Map<string, Verdict>();
      for (const finding of report.findings) {
        const key = await verdictKey(report.target, finding);
        const verdict = fresh.get(finding.fingerprint) ?? store[key];
        if (!verdict) continue;
        known.set(finding.fingerprint, verdict);
        store[key] = verdict;
      }
      const gated = await applyQualityGate(report, allRules, known);
      report = gated.report;
      if (fresh.size > 0) {
        await mkdir(reportsDir, { recursive: true });
        await writeFile(storePath, JSON.stringify(store, null, 2));
      }
      const packFile = flag("--verify-pack");
      if (packFile) {
        await writeFile(resolve(packFile), renderVerifyPack(gated.needsVerification, allRules, config.audit.modelRouting.verify ?? config.audit.modelRouting.capable));
        process.stderr.write(`verification pack: ${gated.needsVerification.length} finding(s) -> ${resolve(packFile)}\n`);
      }
      const g = gated.report.gate;
      if (g && g.evaluated > 0) process.stderr.write(`quality gate: ${g.actionable} actionable, ${g.suppressed} suppressed, ${g.awaitingVerification} unverified candidate(s), ${g.disputed} disputed\n`);
    }
    const suppressedRuleIds = new Set((report.suppressed ?? []).map((x) => x.finding.ruleId));
    if (!argv.includes("--show-suppressed")) {
      const { suppressed: _hidden, ...visible } = report;
      report = visible;
    }
    const historyPath = historyFileFor(reportsDir, report.target);
    const history = await loadHistory(historyPath);
    const executedRules = new Set(report.results.filter((r) => (r.state === "PASS" || r.state === "FAIL" || r.state === "ACCEPTED") && !suppressedRuleIds.has(r.ruleId)).map((r) => r.ruleId));
    const compared = await applyDecisionsAndCompare(report.target, history, report.findings, mandatory, { executedRules, fullScope: depthFlag !== "incremental" && depthFlag !== "quick" && report.efficiency.measured.budgetExhaustedRules === 0 });
    const decided = await applyIntentionalDecisions(compared.findings, context, report.target, mandatory);
    report = { ...report, findings: decided.findings };
    const fpStore = await readJson(resolve(frameworkRoot, "registries/fingerprints.json"), fingerprintStoreSchema, {});
    const reviews = await readJson(resolve(frameworkRoot, "registries/reviews.json"), reviewStoreSchema, {});
    const inventory: TestInventory | undefined = argv.includes("--with-tests") || isPr || depthFlag === "release" ? await buildTestInventory(report.target, scanSettingsOf(config)) : undefined;
    const mutationFile = flag("--mutation-report");
    const mutation: MutationReport | undefined = mutationFile ? (JSON.parse(await readFile(resolve(mutationFile), "utf8")) as MutationReport) : undefined;
    const auditId = auditIdFor(now);
    const model = buildReportModel({ report, rules: allRules, sources: allSources, policyRows: policyStatusFn(allSources, fpStore, reviews, now, config.compliance.maxPolicyAgeDays), profiles: profile ? [profile] : config.audit.profiles, auditId, changes: compared.changes, context: { unknown: context.unknown, intentionalDecisions: context.intentionalDecisions.length, criticalJourneys: context.criticalJourneys.length, applied: decided.applied, rejected: decided.rejected }, ...(inventory ? { testInventory: inventory } : {}), ...(mutation ? { mutation } : {}), includeOptional: argv.includes("--show-optional") });
    const bundleDir = await writeReportBundle(reportsDir, model, report);
    const resolvedNow = compared.changes.resolved;
    await mkdir(reportsDir, { recursive: true });
    await writeFile(historyPath, JSON.stringify(appendAudit(history, auditId, now.toISOString(), compared.snapshotEntries, resolvedNow), null, 2));
    process.stderr.write(`HTML report: ${resolve(bundleDir, "index.html")}\n`);
    const text = renderReport(report, format);
    const outDir = flag("--out");
    if (outDir) {
      const dir = resolve(outDir);
      await mkdir(dir, { recursive: true });
      const ext: Record<string, string> = { markdown: "md", sarif: "sarif", json: "json", html: "html", junit: "xml", csv: "csv" };
      await writeFile(resolve(dir, `qualityguard-report.${ext[format]}`), text);
    } else process.stdout.write(text);
    const failing = report.findings.filter((f) => f.state === "FAIL" && !f.exception);
    if (argv.includes("--require-coverage") && !coverage.complete) {
      process.stderr.write(`coverage incomplete: ${coverage.silentOmissions.length} topic(s) with unresolved project signals; run: qualityguard plan <project> --agent-findings <files> --batches N\n`);
      return exitCodes.validation;
    }
    return argv.includes("--fail-on-findings") && failing.length > 0 ? exitCodes.validation : exitCodes.ok;
  }
  return usage();
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: Error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 3;
  }
);
