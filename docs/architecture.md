# Architecture

QualityGuard is an npm workspace: `packages/core` (library, all logic) and `apps/cli` (`src/main.ts`, a thin argument parser that calls the library). Runtime dependencies: `typescript` (used as a parser by the AST validators), `yaml`, `zod`.

Repository content that the library reads at run time:

| Path | Content |
| --- | --- |
| `rules/**/*.yaml` | One file per rule, validated by `rule-schema.ts` |
| `skills/<name>/` | `SKILL.md`, `topics.yaml`, generated `references/` |
| `adapters/<name>/` | `adapter.yaml` and `guidance.md` per technology |
| `registries/sources/*.yaml` | Reference sources (URL, provider, `verifiedOn`) |
| `policies/*.md` | Audit policies read by agents (evidence, sufficiency, modification, test integrity, ...) |
| `integrations/<agent>/` | Templates for agent instruction files |
| `VERSION` | Framework version, used in cache invalidation and integration manifests |

## Module map (`packages/core/src`)

| File | Responsibility |
| --- | --- |
| `rule-schema.ts` | zod schema and enums for rules (severity, classification, audit block) |
| `rule-loader.ts` | Loads every YAML under `rules/`, validates, adds cross-rule checks (autofix needs `preserveBusinessLogic`, high-risk autofix needs approval, `requires` must be known capabilities, AI and manual rules need an audit block) |
| `sources.ts` | Source schema, `validateReferences` (rules must cite known sources; mandatory providers `apple`, `google`), freshness |
| `registry-cache.ts` | Loads rules, sources and skills together; caches the parsed registry in `registry-cache.json` keyed by a size+mtime signature of rules, sources and skills |
| `capabilities.ts` | Table of capability detectors (path or content regexes), the set of valid capability names |
| `discovery.ts` | Walks the project (depth 4, skips `node_modules`, `.git`, `dist`, `build`, `.dart_tool`, `Pods`, `.gradle`, `.qualityguard`), detects technologies, capabilities and source files (first 512 KB of each file is scanned) |
| `applicability.ts` | Decides applicable / not-applicable / unknown for a rule from technologies, platforms, `requires` and `agentConditions` |
| `validators/*` | Static validators. `types.ts` defines `StaticValidator`; `index.ts` exports `builtinValidators`. Families: `flutter-input`, `mobile-*`, `server-*`, `ast-*` |
| `adapters.ts` | Adapter schema, loader, derivation of which validators are attached to which adapter, capability report |
| `audit.ts` | `runAudit` (the deterministic engine), `mergeAgentFindings`, `overallStatus` |
| `finding.ts` | Result states, finding type, redaction, fingerprints, de-duplication |
| `scoring.ts` | Score from severity weights and confidence factors, with ceilings |
| `config.ts` | `qualityguard.config.yaml` schema, built-in profiles, rule selection, exception matching |
| `project-context.ts` | `project-context.yaml` schema, draft generation, intentional decisions, depth modes |
| `cache.ts` | Result cache for validator output (file signatures) |
| `history.ts` | Audit memory: snapshots, decisions, comparison |
| `ingest.ts` | Validates and machine-checks AI findings |
| `agent-plan.ts` | Builds the plan handed to the agent (pending rules by skill and topic, tiers) |
| `skill-validator.ts`, `skill-builder.ts` | Validates `SKILL.md` files; generates `references/` from `topics.yaml` and rules |
| `report-model.ts` | Builds the report model: categories, compliance sections, resolution plan, completion criteria |
| `html-report.ts`, `html-assets.ts` | Renders the self-contained HTML page |
| `reporting.ts` | JSON, Markdown, SARIF, JUnit and CSV renderers |
| `report-bundle.ts` | Writes the per-audit bundle and defines the history file name |
| `agent-remediation.ts` | Builds `agent-remediation.md/json` from the resolution plan |
| `remediation.ts`, `fixers/*`, `fixers-all.ts` | Fix planning, edits, diff rendering, change records, rollback, deterministic fixers |
| `test-inventory.ts` | Measured test inventory; `isTestArtifact` (test, golden and snapshot path patterns) |
| `mutation.ts` | Simple operator mutation in a temporary copy |
| `integrity.ts` | Diff analysis for test-integrity violations (TQA-INT-001..008) |
| `runtime/*` | Opt-in runtime checks: API, web (Playwright script), Flutter tests, tool detection, mapping results to agent results |
| `policy-sync.ts` | Allowlisted fetch of policy pages, fingerprints, diff, review records, status |
| `integrations.ts` | Install, update and uninstall of agent integrations |
| `eval.ts` | Scores reported findings against a fixture `expected.json` |

## Data flow of an audit (`audit <path>`)

1. **Registry.** `loadRegistry` loads rules, sources and skills (from `registry-cache.json` when the signature matches, unless `--full`). Registry errors (rule schema errors, rule citing an unknown source) abort the run with `Rule registry is invalid`.
2. **Selection.** `selectRules` applies the config (profiles, `excludeRules`, `minimumSeverity`), then the depth filter (`quick` keeps only critical, high and mandatory rules).
3. **Discovery.** `discoverProject` produces technologies, capabilities and the source file list. Configuration, `.qualityguardignore`, `.gitignore` and built-in framework exclusions are applied while walking (`scan.ts`), so excluded directories are pruned before they are entered. File contents are read on demand through a bounded reader (size limit, binary detection, bounded cache); the incremental changed-file set shrinks the list afterwards. Resource diagnostics are part of the report.
4. **Per rule.**
   - status not `active`: NOT_CHECKED;
   - not applicable by technology, platform or missing capability: NOT_APPLICABLE;
   - rule has `agentConditions`: NEEDS_MANUAL_REVIEW until an agent confirms them;
   - no matching validator: `manual-only` gives NEEDS_MANUAL_REVIEW; AI-instructed gives NEEDS_AI_REVIEW (NEEDS_RUNTIME_TEST when the audit mode is `runtime`); otherwise NOT_CHECKED;
   - otherwise the rule is queued for its validators.
5. **Validators run** with bounded parallelism (default 4, `--parallel`), ordered so security, privacy, data and store prefixes run first, then mandatory rules. File reads are shared (`duplicateReadsAvoided` in the efficiency block). If `--max-duration-ms` expires, remaining rules become NOT_CHECKED. A validator exception becomes ERROR for that rule. Hits become FAIL findings; no hits become PASS.
6. **Findings** get stable fingerprints, then config exceptions are attached (an excepted finding stays in the report but is excluded from the score and from `--fail-on-findings`).
7. **CLI post-processing** (in `main.ts`): test-integrity check for `--pr` or `release` depth; `--runtime-results` and `--agent-findings` merged through `mergeAgentFindings`; history comparison and accepted decisions; intentional decisions from `project-context.yaml`; test inventory for `--with-tests`, `--pr` or `release`; optional `--mutation-report`.
8. **Output.** `buildReportModel` then `writeReportBundle`; the chosen `--format` is printed or written to `--out`; history is appended; the cache is saved.

`plan` runs steps 1 to 6 and then `buildAgentPlan`, and exits without writing a report or history.

## The three verification mechanisms

1. **Static validators** (`validators/`). Each validator is bound to one rule and one adapter name, declares `parsing` as `ast`, `structured` or `pattern`, and returns hits with file, line, observed text, evidence and confidence. A PASS from a validator is labelled as a static check that does not prove runtime behavior.
2. **AI findings with machine-verified evidence** (`ingest.ts`). The agent returns `{findings, results}`. For a FAIL the CLI requires the cited file to exist, a line number within the file, and the quote to appear (whitespace-normalized) within the window from 3 lines before to 2 lines after the cited line. Otherwise the finding is kept as UNVERIFIED with low confidence and a note, never as FAIL. Paths that escape the project root are rejected. `results` entries (PASS, NOT_APPLICABLE, ACCEPTED, UNVERIFIED, NEEDS_*) are accepted for known rule IDs; an agent PASS does not override a validator PASS or any FAIL. This checks that evidence exists, not that the agent's conclusion is right.
3. **Runtime checks** (`runtime/`). Opt-in, produce PASS, FAIL or BLOCKED with evidence, and are mapped to rule results by `mapRuntimeResults`. Merged through `--runtime-results`. See `docs/guides/runtime-verification.md`.

Rules that no mechanism covers stay in a pending state and the overall status becomes "Insufficient verification" when nothing else is wrong.

## Caches

- **Registry cache** (`<reports-dir>/registry-cache.json`): signature of path, size and mtime of every YAML and `SKILL.md` under `rules`, `registries/sources` and `skills` (the `references` directories are skipped). `--full` bypasses it.
- **Result cache** (`<reports-dir>/cache-<hash of target path>.json`): stores validator hits per `ruleId|adapter|ruleVersion`, with a content-hash signature (size for files over 2 MB) of every file the validator read and a signature of the full project file listing and technologies. An entry is reused only if the signatures match and its age is below 7 days, or 24 hours for the volatile prefixes SEC, SUP, AUT, ATZ, SES, PRV, APL, GPL, PAY, SUB. A different framework `VERSION` discards the whole cache. Incremental depth neither reads nor writes it. `--full` ignores it.

## Audit history and decisions

`<reports-dir>/history-<hash of target path>.json` keeps the last 20 audits (fingerprint, rule, file, severity, state, file hash) and all decisions made with `accept`. Comparison classifies FAIL findings as new, unchanged or regression (previously resolved fingerprint that came back) and lists resolved ones. A decision applies only while the file hash recorded with it is unchanged; otherwise the finding is reopened with a reason. A decision on a mandatory rule needs approval evidence. Fingerprints are line-independent (rule, file, normalized observation).

## Policies

`policies/*.md` are instructions for agents and reviewers; code does not parse them. The ones the code refers to by name are `test-integrity-policy.md` (integrity findings recommendation text) and the evidence and modification policies named in `CLAUDE.md`. The Quality Sufficiency Policy defines when a finding may be reported at all, the outcomes (PASS, FAIL, ACCEPTED, OPTIONAL, NOT_APPLICABLE, UNVERIFIED, NEEDS_*), severity calibration and the convergence message. Compliance policy sources (Apple and Google pages) are tracked separately by `policy-sync.ts`: fingerprints in `registries/fingerprints.json`, human reviews in `registries/reviews.json`, freshness against `compliance.maxPolicyAgeDays`.

## Scoring

Active (non-excepted) FAIL findings subtract `severity weight x confidence factor` from 100 (critical 25, high 12, medium 5, low 2, informational 0.5; confirmed and high 1, medium 0.7, low 0.4, unknown 0.3). A critical finding caps the score at 49, a high finding at 79. ACCEPTED, OPTIONAL and pending states never change the score. The score says nothing about unverified rules; read it with the coverage figures.

## Overall status

`overallStatus` returns one of: Critical issues detected (any open critical), Action required (open high or medium, or any open mandatory-rule finding), Minor improvements recommended (other open findings), Insufficient verification (no open findings but rules pending), No actionable issues.
