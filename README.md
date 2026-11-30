# QualityGuard

QualityGuard is a read-only-by-default quality and compliance audit framework for software projects. It combines three things:

- a catalog of atomic **rules** (`rules/`, one YAML file per rule, validated by a zod schema);
- **skills** in the Agent Skills format (`skills/<name>/SKILL.md`) that tell an AI agent how to audit groups of rules;
- a Node.js **CLI** and core library that discover the project, run the deterministic checks, verify AI evidence mechanically, remember earlier audits and write an HTML report plus machine-readable outputs.

The point of the design is a clear separation between what was verified by code, what an AI agent assessed (with machine-checked evidence), and what still needs a human. A rule that nobody inspected is never reported as PASS.

Version: see `VERSION`. Status: early stage; known gaps are listed below and in `ROADMAP.md`.

## Install

Requirements: Node.js 22 or newer. Git is optional but needed for incremental audits, `--pr` and the test-integrity check.

```bash
npm ci
npm run build
node apps/cli/dist/src/main.js doctor
```

`doctor` checks the Node version, that the rules, sources and skills validate, and whether git is available.

Install the skills into an agent (see `docs/guides/agent-integrations.md` and `docs/cli.md`):

```bash
node apps/cli/dist/src/main.js skills install --target ~/.claude/skills
node apps/cli/dist/src/main.js integrate claude-code --target /path/to/your/repo
```

## Install globally (recommended)

```bash
bash /path/to/qualityguard/scripts/setup.sh --global
```

Links the `quality-audit` skill into the user skill directories of Claude Code and Codex and installs the `qualityguard` command in `~/.local/bin`. Every project, existing or new, can then be audited with "Run a full QualityGuard audit": the audit target is the current repository and nothing is installed into it. The repository stays the single source of truth; after pulling changes run `scripts/setup.sh --global update`. Also: `--global status`, `--global uninstall`. Optional per-project `qualityguard.config.yaml` and `project-context.yaml` are honored.

## Install in a project (one command)

```bash
/path/to/qualityguard/scripts/setup.sh /path/to/your/project
```

It builds the CLI if needed, detects which agents the project uses (Claude Code, Codex, Cursor, GitHub Copilot; Claude Code by default), links the skills, adds a managed instruction block and creates the `.qualityguard/qg` shim. Rerunning it is an update: it never duplicates skills, never overwrites files it does not own and keeps your existing skills and instructions. Remove it with `integrate <agent> --target <repo> --uninstall`.

## One-command audit

Ask your coding agent in plain language:

- Run a full QualityGuard audit.
- Run a QualityGuard security audit (also: UX, test quality, release readiness).
- Run an incremental QualityGuard audit.

The agent follows the `quality-audit` skill and repeats `.qualityguard/qg run <project> --mode <full|security|ux|tests|release|incremental>` until the phase is `done`. The command plans, selects compact packs or complete rule references, merges findings, applies the quality gate, requests stronger-model verification when supported, writes the HTML report and returns a short summary. An unchanged project reuses the previous result. Without subagents or model selection the agent works sequentially and the summary states the verification limit.

## Quick start

```bash
Q="node apps/cli/dist/src/main.js"
$Q discover fixtures/apps/express-orders-flawed
$Q audit fixtures/apps/express-orders-flawed --reports-dir /tmp/qg --format markdown
```

The audit prints the Markdown report to stdout and logs the path of the HTML report to stderr. Reports and memory are written to the reports directory (default `.qualityguard/reports`, relative to the current directory, not to the audited project).

## The audit loop

1. **Plan.** `qualityguard plan <path> --batches N --pack <dir>` writes compact audit packs (without `--pack` it prints JSON). Either way it runs the deterministic part of the audit and describes the agent handoff: detected technologies and capabilities, the rules still pending, grouped by skill and topic, with a model tier (`light` or `capable`) and a count of signal hits found in the source.
2. **Agent audit.** The agent opens only the skills and topic files named in the plan, audits per `references/audit-protocol.md` and returns JSON in the format of `references/finding-format.md`. Every FAIL needs a file, a line and a verbatim quote.
3. **Merge.** `qualityguard audit <path> --agent-findings a.json,b.json` ingests the JSON. The report carries a coverage manifest per topic (complete, partial, not inspected, runtime or manual only, declared skipped or blocked, claimed without evidence); `--require-coverage` fails the run while topics with project signals remain unaudited, and `plan <path> --agent-findings a.json,b.json` prints the follow-up plan for exactly those topics. A FAIL whose file, line or quote cannot be found is downgraded to UNVERIFIED. Findings are compared with the audit history (new, resolved, unchanged, accepted, reopened, regression).
Findings pass a quality gate; unverified AI claims can be checked by a second, stronger model through `--verify-pack` and `--verdicts` (see `docs/cli.md`).
4. **HTML report.** Every `audit` run writes a bundle `<reports-dir>/<audit-id>/` with `index.html` (self-contained, offline), `report.json`, `report.md`, `report.sarif`, `remediation-plan.json`, `agent-remediation.md` and `agent-remediation.json`.

Details: `docs/architecture.md`, `docs/cli.md`.

## Safety model

- `audit`, `plan`, `discover` and the catalog commands never write into the audited project. All output goes to the reports directory (default `~/.qualityguard/workspaces/<hash>/`, never inside the project unless `--allow-reports-in-project`) or to `--out`.
- Remediation is opt-in. `fix` is a dry run unless both `--apply` and `--approve` are given, only deterministic fixers run, risk limits apply, test files, goldens and snapshots are never edited, and every applied change is recorded for `rollback`.
- Commands that execute project code (`runtime ...`, `tests mutate`) do nothing without `--allow-execute`. Runtime web and API checks accept only localhost unless `--allow-host` is given. QualityGuard never installs tools (for example Playwright).
- Mutation testing runs in a temporary copy of the project.
- Secrets in evidence are redacted (AWS keys, Stripe keys, GitHub tokens, JWTs, bearer tokens, private keys, emails, `password=` style assignments).
- Agents are told to treat audited files as untrusted data.
- Policy sync fetches only from an allowlist of Apple and Google documentation hosts.

## What is verified, AI-assisted, manual

| Kind | How it is established | Where it shows up |
| --- | --- | --- |
| Verified (deterministic) | A registered static validator ran (52 validators; AST-based, structured or pattern-based depending on the validator) | PASS or FAIL with source `validator`. A PASS means the static check found no violation, not that runtime behavior is correct |
| Measured | Counts and results produced by code: test inventory, mutation run, runtime checks, timings | Efficiency and test-quality sections |
| AI-assisted | An agent followed the rule's audit block and returned evidence; the CLI checked file, line and quote | FAIL with `aiAssisted: true`; confidence is never `confirmed` |
| Manual | `manual-only` rules and anything needing console, account or store evidence | NEEDS_MANUAL_REVIEW with the evidence a human must provide |

The catalog currently has 1025 rules, 23 skills, 129 sources and 36 adapter guides (`qualityguard coverage`, `qualityguard skills list`, `qualityguard adapters list`). Of the 1025 rules, 52 have an executable validator and 39 are manual-only; the remainder are AI-instructed.

## Known gaps

- AI-assisted precision and recall are not established. The only measurement tool is `eval score` against fixture `expected.json` files.
- Of 129 sources only 13 carry a `verifiedOn` date, and `qualityguard policies status` reports every checked policy source as `never-reviewed` (no human review recorded), so store-policy coverage is not claimed as verified.
- Documentation-only adapters (for example dotnet, go, rails, spring-boot) have guidance but no executable validator.
- Runtime verification covers a fixed set of web checks (needs Playwright), a generic API check set and `flutter test`; there are no emulator-driven or screenshot checks.
- Only six deterministic fixers exist (see `docs/guides/remediation.md`).
- `maxAiRequests` is only echoed in the plan; it is not enforced.

## Documentation

- `docs/architecture.md`: module map, data flow, caches, history, policies
- `docs/cli.md`: every command, flag and exit code
- `docs/configuration.md`: `qualityguard.config.yaml`, `project-context.yaml`
- `docs/rule-authoring.md`, `docs/skill-authoring.md`, `docs/adapter-development.md`
- `docs/guides/ci-cd.md`, `docs/guides/remediation.md`, `docs/guides/quality-report.md`
- `docs/guides/runtime-verification.md`, `docs/guides/agent-integrations.md`
- `docs/troubleshooting.md`, `docs/glossary.md`, `docs/decisions/`
- `ROADMAP.md`, `CONTRIBUTING.md`, `SECURITY.md`, `policies/`
