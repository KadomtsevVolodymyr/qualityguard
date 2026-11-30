# CLI reference

Run from a built checkout:

```bash
npm run build
node apps/cli/dist/src/main.js <command>
```

Examples below use `qualityguard` for `node apps/cli/dist/src/main.js`. Running the CLI with no or unknown arguments prints the usage text and exits with 2. Arguments are parsed by hand: flags are looked up anywhere in the argument list, and a misspelled flag is silently ignored.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Success |
| 1 | Validation failure: invalid rules, skills or config; unknown rule or finding; `audit --fail-on-findings` with open findings; `integrity check` with unjustified violations; `runtime ...` with a FAIL result; `fix --apply` rolled back by the integrity guard; `adapters list` with adapter errors; `doctor` with a failed required check; refusing to install invalid skills |
| 2 | Usage error: unknown command, missing required argument or flag, invalid `--format` or `--depth` |
| 3 | Uncaught error (message on stderr), for example `Rule registry is invalid`, `tests mutate` without `--allow-execute`, malformed JSON passed to a flag, or an invalid config file |

Commands not listed under code 1 return 0 even when they report problems (for example `eval score`, `policies status`, `rollback` with skipped files).

## Audit

### `audit <path>`

Runs the deterministic audit, merges optional agent and runtime input, writes the report bundle and prints one report format.

| Flag | Meaning |
| --- | --- |
| `--pr` | Shorthand for incremental depth plus the test-integrity check |
| `--incremental` | Same depth as `--depth incremental` |
| `--base <ref>` | Git ref for `--pr`, incremental changed files and the integrity diff. Default `HEAD` |
| `--depth quick\|standard\|deep\|release\|incremental` | Default: `auditPreferences.depth` of the project context, else `standard`. `quick` keeps only critical, high and mandatory rules. `standard` and `deep` currently apply the same rule filter. `release` also runs the integrity check and builds the test inventory. `incremental` limits files to those changed against `--base` plus untracked files, and bypasses the result cache. Outside a git repository the changed-file lookup fails and the audit falls back to the full file set with a warning |
| `--full` | Ignore the result cache and the registry cache |
| `--profile <name>` | One profile (built-in or from the config). Overrides `audit.profiles` |
| `--config <file>` | Config file. Without it the built-in defaults apply; `qualityguard.config.yaml` is not discovered automatically |
| `--context <file>` | Project context. Default `<path>/project-context.yaml`; missing file means an empty context |
| `--agent-findings <file[,file]>` | AI findings JSON (array, or `{findings, results, topics}`); several files (for example one per batch) are merged |
| `--verdicts <file[,file]>` | verifier verdicts; cached per finding and cited-file content, so unchanged claims are not verified again |
| `--verify-pack <file>` | write the AI findings that still need independent verification as one compact file |
| `--show-suppressed` | include suppressed findings and the reason in the report for diagnostics |
| `--no-gate` | disable the finding quality gate |
| `--require-coverage` | exit 1 when applicable topics with project signals were neither audited nor declared skipped or blocked |
| `--runtime-results <file>` | JSON produced by `runtime ... --out` (reads its `agentResults`) |
| `--mutation-report <file>` | JSON produced by `tests mutate`, shown in the test-quality section (not listed in the usage text) |
| `--justifications <file>` | JSON list of test-integrity justifications (see `docs/configuration.md`) |
| `--with-tests` | Add the measured test inventory to the report |
| `--show-optional` | Show OPTIONAL items in the report |
| `--max-duration-ms <n>` | Time budget for the validator phase; remaining rules become NOT_CHECKED |
| `--parallel <n>` | Validator concurrency (default 4) |
| `--usage-file <json>` | `{aiMs, tokens, requests, costUsd}` supplied by the environment; shown as reported, never estimated |
| `--reports-dir <dir>` | Where bundles, history and caches go. Default: `reporting.outputDirectory` inside `~/.qualityguard/workspaces/<hash>/`. Refused inside the audited project unless `--allow-reports-in-project` |
| `--format json\|markdown\|sarif\|html\|junit\|csv` | Format printed to stdout. Default `markdown` |
| `--out <dir>` | Write `qualityguard-report.<ext>` into the directory instead of stdout (`md`, `json`, `sarif`, `html`, `xml`, `csv`) |
| `--fail-on-findings` | Exit 1 when any FAIL finding without an exception remains |

The HTML report path is logged on stderr. The bundle in `<reports-dir>/<audit-id>/` always contains `index.html`, `report.json`, `report.md`, `report.sarif`, `remediation-plan.json`, `agent-remediation.md` and `agent-remediation.json`, regardless of `--format`.

Note: a path that does not exist is not rejected; the audit runs over an empty file list.

```bash
qualityguard audit fixtures/apps/express-orders-flawed --reports-dir /tmp/qg --format json --out /tmp/qg-out
qualityguard audit . --pr --base origin/main --format sarif --out out --fail-on-findings
qualityguard audit app --agent-findings findings.json --runtime-results runtime.json --depth release
```

### `run [path] [--mode full|security|ux|tests|release|incremental] [--force-audit] [--verifier-unavailable <reason>] [--skip-verification <user instruction>] [--max-age-days <n>] [--base <ref>]`
One-command audit driver. Without a path the git root of the current directory is audited. Prints JSON and is rerun until `phase` is `done`. Phase `audit` lists briefs and output paths for agent tasks, phase `verify` lists the verification brief, phase `done` carries `summary` (status, confirmed findings by severity, verification coverage, blockers, limitations, `complete`, HTML report path). Intermediate files live in the workspace outside the project. `<project>/qualityguard.config.yaml` and `project-context.yaml` are used when present.

`security` and `release` use complete rule references, `ux`, `tests` and `incremental` use compact packs, `full` uses complete references for security, authentication, privacy, payments and store topics and compact packs elsewhere.

Verifier integrity: the run never finalizes while candidates await verification unless `--verifier-unavailable <reason>` (no verifier can run; verification scope reported incomplete) or `--skip-verification <user instruction>` (explicit user authorization, recorded) is given. Unverified candidates are preserved and excluded from the confirmed counts, and a later rerun continues the verification.

Freshness: a complete result is reused (`status: unchanged`) only while source, QualityGuard rules and version, configuration, project context, mode, dependency manifests, policy registries and age (default 7 days, `--max-age-days`) are unchanged. Source, rules, framework, configuration, context or mode changes restart the audit; dependency, policy or age changes keep the agent work and redo deterministic checks and verification; an incomplete result resumes with only the unfinished work. No vulnerability feed is queried, so dependency information is covered by manifest changes and the age limit. `--force-audit` discards the previous run.

### `global install | update | status | uninstall [--dry-run]`
Links the `quality-audit` skill from this repository into the user skill directories of Claude Code (`~/.claude/skills`, plus `~/.claude-personal/skills` and `$CLAUDE_CONFIG_DIR/skills` when present) and Codex (`~/.agents/skills`, plus `$CODEX_HOME/skills`), and installs the `qualityguard` command in `~/.local/bin`. Nothing is copied into projects; the repository stays the single source of truth. Existing unrelated skills and files are never replaced. `status` exits non-zero when anything is broken. Run `bash scripts/setup.sh --global` after pulling repository changes to rebuild.

### `plan <path>`

Same options as `audit`. `--pack <dir>` writes self-contained audit packs (one set per batch) instead of the JSON plan. Prints the agent handoff as JSON: technologies, capabilities, count of rules already verified by validators, count of pending rules, and for each skill with pending rules its tier, optional `suggestedModel` (from `audit.modelRouting`), and topics with rule IDs, state, tier and `signalHits`. Also prints `queue`: the topics to audit, project-signal topics first (`mustInspect`), each with a `batch` number. `--batches <n>` splits the queue so parallel agents each take one batch; `--batch <k>` prints only batch k. With `--agent-findings <files>` the plan is restricted to topics that still have unresolved project signals (a follow-up pass). Writes no report; the result cache is updated.

### `discover <path> [--format json]`

Lists detected technologies with confidence and evidence (tab separated), or the full manifest (technologies, capabilities, source files) with `--format json`.

### `context init <path>`

Prints a draft `project-context.yaml` to stdout (features from detected capabilities, an `unknown` list). It does not write the file; redirect it yourself.

### `accept <path> <fingerprint> --reason "..." [--optional] [--evidence "..."] [--config <file>] [--reports-dir <dir>]`

Records a decision for a finding of the last audit stored in the history. Fingerprints are in `report.json` and the HTML report. `--optional` records OPTIONAL instead of ACCEPTED. `--evidence` is required for mandatory rules. The reason must be at least 10 characters. Exit 1 if the fingerprint is unknown or the rule is mandatory without evidence.

## Catalog

- `rules list`: `id`, severity, classification, implementation status, title (tab separated).
- `rules validate`: schema validation, cross-rule checks, source references, and consistency between `implementationStatus: static-validator` and registered validators. Prints `<n> rules valid`.
- `rules explain <ID>`: prints the full rule as JSON.
- `skills list`: skill name and rule count.
- `skills validate`: checks every `SKILL.md` and `topics.yaml` (see `docs/skill-authoring.md`).
- `skills build`: regenerates `references/` for every skill and the marked block in `SKILL.md`. Run it after any rule, topic or skill change.
- `skills install --target <dir> [--copy]`: symlinks (or copies) each skill into `<dir>`. Entries that exist and are not QualityGuard symlinks are skipped with a message. Refuses when skills are invalid.
- `skills uninstall --target <dir>`: removes only symlinks that point at this checkout.
- `adapters list`: name, kind, executable or documentation-only, validator count, parsing kind.
- `coverage`: JSON with rule counts, executable validators, manual-only, counts by classification and prefix, and number of sources and verified sources.
- `config validate <file>`: schema plus semantic checks (unknown profiles, exceptions for unknown rules, mandatory-rule exceptions without `approvalEvidence`, expired or inverted dates).

## Verification

### `runtime detect`
Reports which tools are present: playwright, node, flutter, adb, xcrun-simctl, maestro, appium, lighthouse, axe. Detection only; nothing is installed.

### `runtime api <baseUrl>` / `runtime web <baseUrl>` / `runtime flutter <dir>`
| Flag | Meaning |
| --- | --- |
| `--allow-execute` | Required. Without it every check is BLOCKED and a notice is printed |
| `--allow-host <h>` | Replaces the default allowlist (`localhost`, `127.0.0.1`, `::1`) with one host |
| `--spec <file>` | `api` only: JSON array of API checks instead of the standard set |
| `--project <dir>` | `web` only: project directory passed to the web checks |
| `--integration` | `flutter` only: run `flutter test integration_test` instead of `flutter test` |
| `--out <file>` | Write `{results, agentResults}` to the file instead of stdout |

Exit 1 if any check FAILs. BLOCKED is not a failure. See `docs/guides/runtime-verification.md`.

### `tests inventory <path>`
Prints the measured test inventory as JSON (frameworks, per-file metrics, totals, test types, churn). It always prints JSON; a `--format` flag is ignored.

### `tests mutate <path> --cmd "<test command>" --allow-execute [--max <n>]`
Copies the project to a temporary directory, runs the command as a baseline, then runs it once per mutant (default 20 mutants, 120 s timeout each). Prints a JSON report with `killed`, `survived`, `score` (null when no mutants ran). Without `--allow-execute` it fails with exit 3.

### `integrity check <path> [--base <ref>] [--justifications <file>]`
Analyses the git diff against `--base` (default `HEAD`, plus untracked files) for weakened tests. Prints JSON. Exit 1 if any violation is unjustified. Requires a git repository; otherwise the command fails with exit 3.

### `eval score <expected.json> <findings.json>`
Scores reported findings (an array or a `report.json`) against a fixture `expected.json`: seeded true positives, false positives, near-miss and not-applicable false positives, false negatives, precision and recall.

### `policies status | sync [ids...] | diff | verify <id> --reviewer <name> [--attest]`
- `status`: one row per Apple and Google source with state `verified-current`, `stale`, `changed-since-review`, `never-reviewed` or `unreadable-by-sync`.
- `sync`: fetches the allowlisted pages (all Apple and Google sources, or the given IDs), stores a fingerprint, text length and a script-rendered flag in `registries/fingerprints.json`.
- `diff`: reports sources whose latest fingerprint changed.
- `verify <id> --reviewer <name>`: records a human review in `registries/reviews.json`. For a page flagged script-rendered, the review is only valid with `--attest`, which records that the reviewer read the live page.

## Remediation

- `fix <path> [--max-risk trivial|low|moderate] [--rule <ID>] [--apply --approve]`: audits, plans fixes, prints one line per FAIL finding (`rule`, `decision`, `reason`) and a diff for each proposal. Default max risk `low`. `--apply` without `--approve` stays a dry run. With both, it writes the changes and a record in `<path>/.qualityguard/changes/<id>.json`, runs the integrity check, rolls back on unjustified violations (exit 1), and re-audits the changed files.
- `rollback <path> <change-record.json>`: restores each file whose current content still matches the recorded post-fix hash; others are reported as skipped.

See `docs/guides/remediation.md`.

## Integrations

- `integrate <claude-code|codex|cursor|github-copilot|generic> --target <repo> [--copy] [--skills-dir <d>] [--dry-run] [--uninstall]`
- `integrate status --target <repo>`: agent, version, current or outdated, skill count.
- `update --target <repo>`: reinstalls every recorded integration.

See `docs/guides/agent-integrations.md`.

## Misc

- `doctor`: environment checks (see README). A missing git is a warning, not a failure.
- `version`: prints the contents of `VERSION`.

## Finding quality gate and model routing

The gate runs on every audit. Without a verifier it removes only clearly low-value AI claims: no stated impact, informational items, low-severity recommendations and low-confidence claims. It never removes deterministic validator hits, mandatory-rule findings or critical findings, and a verifier that rejects one of those only marks it disputed. Claims outside detected applicability are kept for confirmation unless low severity. Verified duplicates stay listed on the surviving finding.

Use packs for routine audits. For store release audits use the JSON plan with full topic files, which had better store recall in evaluation. In evaluation a haiku-class verifier lost seeded defects and a sonnet-class verifier lost none (single run).

Selective verification (the recommended flow):

1. `plan <path> --batches 2 --pack packs/` and run one lightweight auditor per batch.
2. `audit <path> --agent-findings a.json,b.json --verify-pack verify.md`
3. Give only `verify.md` to a more capable model. It returns verdict JSON.
4. `audit <path> --agent-findings a.json,b.json --verdicts verdicts.json --require-coverage`

`audit.modelRouting.verify` in the config is printed into the pack as a hint. QualityGuard does not call or select models; the environment that runs the agents does.
