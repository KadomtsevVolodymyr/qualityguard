# Configuration

Two files configure an audit. Neither is discovered implicitly except the project context.

| File | Passed with | Default |
| --- | --- | --- |
| Config (`qualityguard.config.yaml`) | `--config <file>` | Built-in defaults. The file in the framework root is a sample for auditing QualityGuard itself and is not read unless passed |
| Project context (`project-context.yaml`) | `--context <file>` | `<audited project>/project-context.yaml`; a missing file means an empty context |

Validate a config with `qualityguard config validate <file>`. Both schemas are strict: unknown keys are errors, and a file that fails schema validation aborts the command with exit 3. Semantic problems found by `config validate` (unknown profile, bad exception) are only recorded in the report's `configErrors` during an audit; they do not stop it, so run `config validate` in CI.

## Config schema

```yaml
version: 1
audit:
  profiles: []
  excludeRules: []
  excludePaths: []
  includePaths: []
  useGitignore: true
  limits: { maxFileBytes: 2097152, maxCacheBytes: 67108864, maxTotalReadBytes: 2147483648, maxDepth: 12, concurrency: 16 }
  minimumSeverity: informational
  modelRouting: { light: "<model name>", capable: "<model name>" }
  maxAiRequests: 40
profiles:
  my-profile:
    prefixes: [SEC, PRV]
    ruleIds: [UX-INP-001]
    platforms: [android]
    technologies: [flutter]
exceptions:
  - ruleId: SEC-TLS-001
    scope: "lib/legacy/*"
    justification: "Legacy endpoint behind a VPN, removal tracked"
    owner: security-team
    created: 2026-11-01
    expires: 2027-02-01
    riskAcceptance: "Accepted by CTO"
    approvalEvidence: "TICKET-123"
reporting:
  outputDirectory: .qualityguard/reports
compliance:
  requireFreshPolicies: true
  maxPolicyAgeDays: 90
```

Only `version: 1` is required. Fields:

- `audit.profiles`: profile names applied when `--profile` is not given.
- `audit.excludeRules`: rule IDs never run.
- `audit.excludePaths`: paths pruned during discovery. Patterns are root-relative globs (`*`, `**`, `?`); a pattern naming a directory (or ending in `/*`) prevents that directory from being entered at all. Excluded directories are never read, hashed or indexed by any stage (discovery, planning, caching, fingerprints, audit).
- `audit.includePaths`: explicit inclusion overrides. A matching path is scanned even when a built-in rule, `.gitignore` or `excludePaths` would exclude it. A `.qualityguardignore` file at the project root adds gitignore-style exclusions, and lines starting with `!` act as inclusion overrides.
- `audit.useGitignore`: prune directories that are ignored by Git (via `git ls-files`, or by parsing `.gitignore` files outside Git repositories). Ignored files inside kept directories, such as `.env`, are still indexed, and untracked files are always included.
- `audit.limits`: `maxFileBytes` (files above it are not read; checks that needed them are reported UNVERIFIED), `maxCacheBytes` (bounded file content cache), `maxTotalReadBytes`, `maxDepth` and `concurrency`.
- Built-in exclusions cover VCS metadata, dependency folders, package caches, virtual environments (any directory with `pyvenv.cfg`), framework caches and previous reports. `build`, `dist`, `out`, `target` and `coverage` are excluded only next to a project manifest, so source folders with those names are kept.
- `audit.minimumSeverity`: rules less severe than this are not run. Order: critical, high, medium, low, informational.
- `audit.modelRouting`: model names echoed into the `plan` as `suggestedModel` per tier. QualityGuard does not call any model.
- `audit.maxAiRequests`: echoed in the plan budget. It is not enforced.
- `reporting.outputDirectory`: reports directory. A relative value is placed under the audited project's workspace `~/.qualityguard/workspaces/<hash>/`, an absolute value is used as is; either way the CLI refuses a location inside the audited project unless `--allow-reports-in-project` is passed. `--reports-dir` overrides it. It holds report bundles, history, the result cache and the registry cache.
- `compliance.maxPolicyAgeDays`: age after which a policy source counts as stale in the report and in `policies status`. `requireFreshPolicies` is accepted by the schema but nothing reads it.

## Profiles

A profile selects rules; a rule is selected when it matches any selector of any active profile. Selectors: `ruleIds`; `prefixes` (the first segment of the rule ID, for example `SEC`); `platforms`; `technologies` (matched against the rule's own `platforms` and `technologies`). With no active profile every rule is selected. A custom profile with the same name as a built-in one wins.

Built-in profiles (prefix selections): `security` (SEC ATZ AUT SES SUP PRV), `privacy` (PRV), `ux` (UX UI ACC NAV FLW LCY FRM), `accessibility` (ACC), `reliability` (NET DAT STO MEM PRF), `backend` (BE API DB INF CI OBS TST), `production` (PRD REL OBS CI), `payments` (PAY SUB), `store-apple` (APL), `store-google` (GPL), `store-all` (APL GPL), `mobile` (MOB NTF DLK LCY APL GPL), `web` (WEB ACC UI). `--profile` takes a single name.

## Exceptions

An exception suppresses scoring and `--fail-on-findings` for matching FAIL findings, but the finding stays in the report with owner, justification and expiry, and the report lists exceptions in use.

- `scope`: `*` (default), an exact file path, or a directory prefix ending in `/*`.
- `justification` at least 10 characters, `owner` at least 2, `riskAcceptance` at least 5, dates as `YYYY-MM-DD`.
- Validation errors: unknown rule, `expires` before `created`, `expires` in the past, and, for rules classified `mandatory`, a missing `approvalEvidence`.
- An exception does not apply to rules that were never reported as FAIL; it matches findings, not rules.

Exceptions are different from rule-level `exceptions` text in rule YAML (documentation of valid exceptions for agents) and from accepted decisions (below).

## Depth modes

Set with `--depth` or `auditPreferences.depth` in the context.

| Depth | Effect today |
| --- | --- |
| `quick` | Only rules that are critical, high or mandatory |
| `standard` | All selected rules (default) |
| `deep` | Same rule set as `standard`; no extra checks are implemented for it |
| `release` | All rules, plus test-integrity check and test inventory |
| `incremental` | Only files changed against `--base` (plus untracked); no result cache; needs git |

`--pr` selects `incremental` and adds the integrity check.

## Budgets

- `--max-duration-ms`: wall-clock budget for the static validator phase. Rules not started in time are NOT_CHECKED with an explanation; the efficiency block reports how many.
- `--parallel`: validator concurrency (default 4).
- `maxAiRequests` and `--usage-file`: informational only (see above). Token, AI time and cost figures appear only when supplied through `--usage-file` (`{aiMs, tokens, requests, costUsd}`).

## Model routing

`plan` assigns each skill a tier. A rule is `capable` when its prefix is SEC, SUP, AUT, ATZ, SES, PRV, PAY, SUB, APL or GPL, or it is critical, or mandatory; otherwise `light`. A skill is `capable` if any of its pending rules is. `audit.modelRouting.light` and `.capable` are copied into the plan as `suggestedModel`.

## Reporting directory

For each audited path the reports directory contains:

```
<audit-id>/index.html report.json report.md report.sarif remediation-plan.json agent-remediation.md agent-remediation.json
history-<hash>.json      audit memory and decisions
cache-<hash>.json        validator result cache
registry-cache.json      parsed rule registry
```

`<audit-id>` has the form `YYYYMMDD-HHMMSS` (UTC). Keep the directory outside the audited repository or ignore it; discovery skips a `.qualityguard` directory inside the project.

## Project context schema (`project-context.yaml`)

```yaml
version: 1
project:
  name: shop
  type: mobile
  distribution: [app-store, google-play]
features:
  - { name: purchases, status: present, evidence: [lib/billing.dart] }
criticalJourneys:
  - { name: checkout, steps: [cart, pay, confirm] }
constraints: ["No third-party analytics"]
intentionalDecisions:
  - ruleId: UX-INP-001
    scope: lib/login.dart
    decision: "Keyboard stays open on purpose"
    rationale: "Single field screen, dismissing would hide the submit button"
    owner: ux-lead
    evidenceFile: lib/login.dart
    evidenceSha: 0123456789abcdef
    approvalEvidence: "TICKET-45"
auditPreferences: { depth: standard, showOptional: false }
unknown: ["target audience"]
```

`qualityguard context init <path>` prints a draft. `features[].status` is `present`, `absent` or `unknown`; `unknown` lists open questions and is shown in the report. The schema is strict.

Intentional decisions turn a FAIL on the matching rule (and `scope`: `*` or an exact file) into ACCEPTED, with the decision text appended to the observation, in these cases only:

- the rule is not mandatory, or `approvalEvidence` is present;
- if `evidenceFile` and `evidenceSha` are both set, the first 16 hex characters of the SHA-256 of that file still equal `evidenceSha`. If the file changed, the decision is reopened and the report lists why.

Scope matching here is exact (`*` or the finding's file); there is no prefix matching. ACCEPTED findings never lower the score.

## Accepted decisions (history)

`qualityguard accept <path> <fingerprint> --reason "..."` stores a decision in the history file together with the hash of the cited file. It holds until that file changes. The reason must be at least 10 characters; mandatory rules need `--evidence`. Prefer `accept` for one-off triage and `intentionalDecisions` for decisions that belong in the repository.

## Justification files (test integrity)

`--justifications <file>` (for `audit --pr` or `release`, and `integrity check`) is a JSON array:

```json
[{ "file": "test/cart_test.dart", "reason": "Requirement changed: discount removed", "evidence": "TICKET-77", "kind": "requirements-changed" }]
```

`kind` is optional (`requirements-changed`, `expectation-incorrect`, `maintainability`, `baseline-reviewed`). A violation is justified when an entry has the same `file` (or `"*"`) and non-empty `reason` and `evidence`. Justified violations remain visible in the report; they only stop being unjustified. The entry is matched by file, not by violation kind, so a broad justification covers every violation in that file.
