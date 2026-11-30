# Completion ledger and requirements traceability

Status vocabulary: NOT_STARTED, PARTIAL, IMPLEMENTED (code exists and runs), VERIFIED (automated evidence listed), BLOCKED (external), NOT_APPLICABLE.
Nothing here is marked VERIFIED without a test, command or measurement named in the Evidence column. Run `npm run verify` to regenerate most of the evidence; `qualityguard coverage` prints the live counts.

## Requirements from the whole project history

| # | Requirement (source) | Status | Implementation | Evidence | Gaps |
| --- | --- | --- | --- | --- | --- |
| 1 | Create a skills project folder (first request) | VERIFIED | `~/StudioProjects/skills/qualityguard` | directory exists | none |
| 2 | Rule schema, registry, source registry, validation (brief 7) | VERIFIED | `rule-schema.ts`, `rule-loader.ts`, `sources.ts` | `npm run validate`, core tests | none |
| 3 | Agent Skills specification compliance (brief 6) | VERIFIED | `skill-validator.ts`, 23 skills | `skills validate` (spec fetched 2026-11-30) | none |
| 4 | Skills consolidated to 18-25 global skills (final directive 2) | VERIFIED | `skills/*`, `topics.yaml`, `registries/skill-aliases.yaml`, `scripts/consolidate-skills.mjs` | 23 skills, every rule in a topic (test), aliases for all 91 old names | old names are aliases only, no separate compatibility install |
| 5 | Rule catalog 1,000+ with actionable audit instructions (original, directive 1-2) | IMPLEMENTED | `rules/**` (1,025), `audit` blocks | `rules validate`, `docs/evaluation.md` | rule text accuracy is only sampled by the fixture evaluation (277 rules inspected by agents); not reviewed rule by rule by a human |
| 6 | Project discovery, capabilities, applicability (brief 12-13) | VERIFIED | `discovery.ts`, `capabilities.ts`, `applicability.ts` | tests; the evaluation exposed and fixed an applicability gap (infrastructure/CI/database technologies) | detection is heuristic text matching |
| 7 | Audit orchestration, findings, evidence, redaction, dedupe, scoring (brief 14-16, 19) | VERIFIED | `audit.ts`, `finding.ts`, `scoring.ts`, `ingest.ts` | tests incl. fabricated-evidence downgrade, determinism, audit-only invariance | none |
| 8 | Reports: HTML, JSON, Markdown, SARIF, JUnit, CSV, remediation plan (brief 21, HTML directive) | VERIFIED | `html-report.ts`, `html-assets.ts`, `reporting.ts`, `report-bundle.ts` | tests incl. hostile-content escaping, offline CSP | HTML report not exercised in a real browser by a test |
| 9 | Quality Sufficiency, business context, cross-skill, cost-benefit, change budget, regression, audit memory, definition of done, test integrity policies | VERIFIED | `policies/*.md`, `report-model.ts`, `history.ts`, `project-context.ts`, `integrity.ts` | tests: conflict resolution, budget deferral, accepted/reopened/regression, completion criteria | cost-benefit is rule-based (severity and fix risk), not a full model |
| 10 | Audit depths, caching, incremental, budgets, parallelism (efficiency directive) | VERIFIED | `audit.ts`, `cache.ts`, `registry-cache.ts`, `agent-plan.ts` | tests, `docs/benchmarks.md` | token usage only when supplied via `--usage-file`; no real AI cost data |
| 11 | Model routing and context loading (directive 12) | IMPLEMENTED | `agent-plan.ts` (tiers, signal hits), generated compact `references/rules-<topic>.md`, `config.audit.modelRouting` | plan output, tests | routing only suggests a model; actual agent selection is the caller's |
| 12 | AI-agent evaluation with precision and recall (directive 3) | VERIFIED (measured) | `scripts/eval-pipeline.sh`, `scripts/eval-summary.mjs`, `eval.ts`, `docs/evaluation.md`, `registries/evaluation.json` | rounds 1-3 of 8 blind haiku runs each, independent sonnet adjudication; instructions of 51 rules refined from observed errors; round 3: recall 0.688 (53/77 seeded), adjusted precision 0.857 | recall is moderate; adjudication is model-based; one run per app per round |
| 13 | Apple and Google policy verification (directive 4) | PARTIAL | `registries/verification.json`, `policy-verification.ts`, `policy-sync.ts`, `docs/compliance/*` | 190 records, 168 source-verified, spot-checked 8/8 by an independent script; `policies recheck` re-fetches excerpts | human review count is 0 (never claimed); 11 unreadable; App Store Connect and Play Console state needs the account owner |
| 14 | Runtime verification (directive 5) | PARTIAL | `runtime/*` | API checks tested against local servers; Flutter wrapper executed a real `flutter test`; Playwright checks executed against a real browser when available | mobile device checks (adb, simulators) and Maestro/Appium not exercised: BLOCKED without devices; Playwright is not bundled |
| 15 | Safe remediation (directive 6) | VERIFIED | `remediation.ts`, `fixers/*`, `agent-remediation.ts` | 6 deterministic fixers, dry-run, approval, rollback, symlink escape refusal, integrity guard, tests | only 6 fixers by design (agent-ready bundles cover the rest) |
| 16 | Adapters with honest capabilities (directive 7) | PARTIAL | `adapters/*`, `adapters.ts`, `validators/ast-*.ts` | `adapters list`: executable vs documentation-only per adapter | 13 adapters documentation-only (Go, Laravel, Rails, Spring Boot, .NET, gRPC, GraphQL, WebSocket, MongoDB, Redis, Firebase, Supabase, GitLab CI); Dart has no AST parser |
| 17 | Integrations: Claude Code, Codex, Cursor, Copilot install/update/uninstall (directive 8) | VERIFIED (file level) | `integrations.ts`, `integrations/*`, CLI `integrate`, `update` | tests for all four agents: install, idempotent update, uninstall restores bytes; official docs read 2026-11-30 | not exercised inside the real agent applications; Copilot SKILL.md and Cursor skills formats unverified |
| 18 | CI/CD, clean-environment install, release validation, update (directive 9) | IMPLEMENTED | `.github/workflows/ci.yml`, `scripts/verify-clean-install.sh`, `scripts/release-check.mjs`, `qualityguard update` | clean install script passes locally (npm ci, build, validate, audit, integrate/uninstall) | the workflow itself has never run on GitHub (no remote, nothing pushed) |
| 19 | Documentation (directive 10) | IMPLEMENTED | `README.md`, `docs/*`, ADRs 0001-0008, `report-template.md` | written from the code, commands run | prose accuracy is not machine-verified |
| 20 | test-quality-audit integrated into audits, PR, release, remediation; full Test Integrity Policy (directive 11) | VERIFIED | `integrity.ts`, `test-inventory.ts`, `mutation.ts`, `audit --pr`, release depth, `fix` guard | integrity tests (skips, deletions, loosened assertions, baselines, thresholds, CI gates, non-ASCII paths, justifications) | diff analysis is heuristic |
| 21 | Final report (directive 13) | see final response | this file, `docs/evaluation.md`, `docs/benchmarks.md` | | |
| 22 | Independent self-audit (directive 14) | VERIFIED | independent reviewer found 17 items; confirmed ones fixed with regression tests (`selfaudit.test.ts`); framework audits itself clean under its own config | `selfaudit.test.ts`, `quality.test.ts` | reviewer was a model; no external security review |
| 23 | English only, no ordinary comments, no commits or publishing | VERIFIED | `scripts/release-check.mjs` (AST-based comment check) | CI step | nothing committed, pushed or published |
| 24 | Light models for routine agent work | IMPLEMENTED | all evaluation, authoring and documentation agents ran on haiku or sonnet | session record | a few earlier agents ran on the default model before the instruction |

## Known genuine external blockers

- Developer-account state (App Store Connect, Play Console), tax/banking, agreements: only the account owner can supply evidence.
- Human review of policy sources: `policies verify` records it; none has been recorded.
- Real mobile devices/simulators for runtime checks.
- Running the GitHub Actions workflow and installing into the real agent applications.

## Reliability pass (2026-11-30)

| Item | Status |
| --- | --- |
| Coverage manifest and batched orchestration | VERIFIED |
| Missed-finding root causes (engine fixes, topic selection) | IMPLEMENTED |
| Independent fixture validation | VERIFIED |
| Blinded re-evaluation incl. holdouts and sampled precision (store-release and clean variants not run; 90% targets not met) | PARTIAL |
| Claude Code integration (skills listed and invoked in a real headless run) | VERIFIED |
| Codex integration (CLI not installed); Cursor and Copilot real trials | BLOCKED |
| Official documentation re-check: Cursor, Copilot, Codex skill formats; Cursor and Copilot now install into official skill folders | VERIFIED |
| Apple/Google source gaps (170 verified, 11 partial, 9 unreadable) | PARTIAL |
| Flutter, web, backend HTML reports, repeat audit and accept stability | VERIFIED |
| Self-audit (deterministic audit of the framework itself, 0 findings) | VERIFIED |

## Signal-to-noise pass (2026-11-30)

| Item | Status |
| --- | --- |
| Finding quality gate with diagnostics, verdict cache and duplicate credit | VERIFIED |
| Selective verification flow; haiku and sonnet verifiers benchmarked | VERIFIED (single runs) |
| Model routing | IMPLEMENTED as hints and verification packs; the host selects models |
| Token bottleneck measured and reduced with audit packs | VERIFIED, with lower topic completeness and store recall |
| Store-release and clean scenarios, new independent holdout | VERIFIED |
| 90% recall and precision targets | NOT MET |
