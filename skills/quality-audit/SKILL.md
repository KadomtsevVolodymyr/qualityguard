---
name: quality-audit
description: "Run a QualityGuard audit (use for \"Run a full QualityGuard audit\", security, UX, test quality, release readiness or incremental audits). Entry point for any QualityGuard audit: plans which global skills apply to a repository, applies the quality sufficiency policy, merges AI findings with deterministic results and builds the prioritized resolution plan. Use first when asked to audit, review release readiness or check overall quality of an app, web project or backend."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: ""
---

# Quality audit (entry point)

## Purpose
Run a complete, proportionate QualityGuard audit. Find meaningful defects, accept valid implementations, and stop when nothing actionable remains.

## Scope
The repository you were pointed at. Never modify it unless the user explicitly asked for remediation.

## Applicability
Always applicable as the coordinator. `run` selects which skills and rule topics apply; load only what the task briefs name.

## Audit workflow
Triggers: "Run a full QualityGuard audit", "Run a QualityGuard security / UX / test quality / release readiness audit", "Run an incremental QualityGuard audit". Map the request to a mode: full, security, ux, tests, release, incremental.
1. Run `qualityguard run --mode <mode>` from the project directory. The audit target is detected automatically (git root of the current directory); pass a path only when the user named another project. If `qualityguard` is not on PATH, try `.qualityguard/qg run ...`. Never run plan, audit, verification or report steps by hand; `run` does discovery, rule selection, depth, strategy, merging, quality gate, deduplication, sufficiency and the HTML report.
2. If the command is missing or fails to start, stop and report the actual problem and its fix (for example `bash <QualityGuard repo>/scripts/setup.sh --global`, or `qualityguard global status`). Do not substitute project test, lint or other scripts for the audit and do not simulate it.
3. The command prints JSON. When `status` is `needs-agent-work`, perform every entry in `tasks`: read its `brief`, audit the project read-only following `references/audit-protocol.md`, write the JSON described by `references/finding-format.md` plus the `topics` array to the task `output` path. Use parallel subagents when the environment supports them, otherwise work through the tasks sequentially yourself. Honor each task `tier` and `model` when model selection is available.
4. Phase `verify`: give the `brief` to the strongest available model, preferably a separate subagent, and write the verdict array to `output`. Never skip it to finish faster. Only when no verifier can run at all, rerun with `--verifier-unavailable "<actual reason>"`: the report keeps the candidates unverified, marks verification incomplete, and a later rerun continues the verification. `--skip-verification "<the user's own words>"` is allowed only when the user explicitly told you to skip verification.
5. Rerun the same command after each phase until `phase` is `done`. `reuse` explains what was carried over: `restart` after source, rule, framework, configuration, context or mode changes; `refresh` after dependency, policy-evidence or age changes (agent work reused, checks redone); `resume` after an incomplete run. `status: unchanged` means nothing relevant changed and the previous complete result is reused. Use `--force-audit` only when the user asks for a fresh audit.
6. Resolve conflicting recommendations by the precedence in policies/cross-skill-coordination-policy.md.

## Final answer
Reply with only `summary.userMessage` facts: overall status, confirmed actionable findings by severity, verification coverage, important unresolved blockers and limitations, the HTML report path and whether further changes are recommended. Do not describe internal orchestration. Without subagents or model selection, say so as a verification limitation; never claim autonomous steps that did not run.

## Evidence requirements
Every FAIL needs file, line and a verbatim quote; fabricated evidence is downgraded automatically. A rule not inspected is UNVERIFIED, never PASS.

## False positives
Apply policies/quality-sufficiency-policy.md: different is not incorrect, valid alternatives are ACCEPTED, optional enhancements are not findings.

## Remediation constraints
Follow policies/modification-policy.md and policies/test-integrity-policy.md. Remediation is opt-in and a separate step; use `qualityguard fix` (dry-run first) or the agent-ready tasks in remediation-plan.json.

## Acceptance criteria
policies/definition-of-done-policy.md is met, or the report states which criteria are open.

## Output format
Per-task findings JSON as the CLI requests, then the final summary. The HTML report and remediation-plan.json come from the CLI.

<!-- qualityguard:references:begin -->
## References
Open only what the audit plan names.
- references/audit-protocol.md: how to audit and prove findings.
- references/finding-format.md: required JSON output.

<!-- qualityguard:references:end -->
