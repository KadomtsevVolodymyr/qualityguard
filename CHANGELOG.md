# Changelog

## Unreleased: large repository scalability

- Discovery prunes excluded directories before entering them: built-in framework exclusions, `.gitignore` (Git-aware), `.qualityguardignore`, `audit.excludePaths` globs and `audit.includePaths` overrides; configuration is loaded before discovery in every stage.
- Bounded, on-demand file reads: size limit, binary detection, bounded content cache, streaming reads and streaming fingerprint hashes; no whole-repository string is built for planning.
- Checks that could not read a relevant file within limits are reported `UNVERIFIED`; resource diagnostics are added to the report and the HTML report.
- `run` reports crashed, out-of-memory, empty or truncated subprocess output as a phase error (`failure.json`) instead of "Unexpected end of JSON input".

## Unreleased: one-command audit

- Global install: `scripts/setup.sh --global [install|update|status|uninstall]`, `global` command, path-less `run` that audits the current git root, project config auto-detection.
- Verifier integrity: no silent verification skip (`--verifier-unavailable <reason>`, `--skip-verification <user instruction>`); incomplete results resume later.
- Audit freshness: fingerprints for source, rules, framework, config, context, mode, dependencies, policy registries and age; restart, refresh or resume instead of blindly reusing; `--force-audit`.

- `run <path> --mode full|security|ux|tests|release|incremental`: resumable orchestration with automatic strategy (compact packs, or complete rule references for security, release and sensitive topics), verification phase, HTML report and short summary; unchanged projects reuse the last result.
- `tests` built-in profile.
- `scripts/setup.sh` single-command install and the managed `.qualityguard/qg` shim; `quality-audit` skill and integration templates rewritten around `run`.

## Unreleased: signal to noise

- Mandatory finding quality gate, `--verdicts`, `--verify-pack`, `--show-suppressed`, `--no-gate`, `audit.modelRouting.verify` hint.
- `plan --pack` compact audit packs and compact per-topic results.
- `scripts/gate-benchmark.mjs`.

## Unreleased: reliability

- Topic coverage manifest, `--require-coverage`, prioritised and batched plan queue, follow-up plan.
- Fixed shared-preferences token detection through constant keys, web httpClient and deepLinks detection, agent result `note` aliases.
- Fixtures independently validated; three holdout apps added; scorer separates confirmed and questionable findings.
- `integrate cursor` installs into `.cursor/skills`, `integrate github-copilot` into `.github/skills`.
- Policy recheck retries; replaced two dead official URLs and refreshed the Play Billing record.

## 0.1.0 (unreleased)
- Consolidated 91 skills into 23 global skills with topic rule files (`topics.yaml`, `skills build`); aliases in `registries/skill-aliases.yaml`.
- AI-assisted audit workflow: `plan` (topics, model tier, signal hits), findings ingestion with machine-checked evidence, fixture evaluation (`eval score`, `docs/evaluation.md`).
- Policy verification records (`registries/verification.json`), `policies coverage`, `policies recheck`; policy fetcher refuses redirects outside the allowlist.
- Runtime verification (API, Playwright web, Flutter, adb, simulators) behind `--allow-execute`.
- Test integrity enforcement (`integrity check`, `audit --pr`, release depth, `fix` guard), test inventory and mutation runs.
- Integrations: `integrate`, `integrate status`, `update` for Claude Code, Codex, Cursor, GitHub Copilot, generic.
- CI workflow, clean-install and release checks; documentation set and ADRs 0002-0008.
- Fixers and AST validators; adapters report executable vs documentation-only capability.
- Self-audit fixes: git argument injection, reports never written inside the audited project, dry-run safety, monorepo incremental paths, stale-PASS guards, content-hash cache signatures, symlink escape refusal, accepted-decision rules for critical findings.
- Added quality sufficiency, audit memory, project context, depth modes, HTML report, result caching, remediation plan with budgets.
- Core: rule schema, source registry, skill validation, discovery with capabilities, applicability engine, finding model with redaction and dedupe, audit orchestrator, JSON/Markdown/SARIF reports.
- CLI: rules, skills (list, validate, install, uninstall), coverage, discover, audit.
- Catalog: 893 rules, 90 skills (security, privacy, auth, UX, UI, accessibility, reliability, platform, backend, infrastructure, Apple and Google Play compliance).
- Validators: Flutter UX-INP-001 and UX-INP-003.
