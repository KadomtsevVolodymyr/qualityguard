# Troubleshooting

## `Rule registry is invalid: ...` (exit 3)

`audit`, `plan` and `fix` stop when the rules, sources or references do not validate, and print the first 10 errors. Typical causes: a rule cites a source ID that is not in `registries/sources/*.yaml` (`unknown source <id>`), a schema error in a rule file, a mandatory rule with no binding Apple or Google source. Run `qualityguard rules validate` for the full list, fix the rule or add the source, and re-run. If rule or source files are being edited while you audit, the error can appear and disappear between runs; validate again once the edits are finished.

## `unknown capability <name> in requires`

A rule's `requires` contains a name that is not in `packages/core/src/capabilities.ts`. Fix the typo or add a detector (see `docs/rule-authoring.md`).

## `claims a static validator but none is registered` / `has a registered validator but status is ...`

`implementationStatus: static-validator` and the validator registry must agree in both directions. Set the status to match, or register the validator.

## Stale or wrong results from the cache

Validator results are reused when the files a validator read have the same size and modification time, and are re-run after 7 days (24 hours for security, privacy, auth, session, payment and store prefixes). If a result looks stale, for example after restoring files with preserved timestamps or after editing a validator without bumping its rule `version`, run the audit with `--full`, which ignores the result and registry caches. The caches live in the reports directory (`cache-<hash>.json`, `registry-cache.json`); deleting them is safe. A different framework `VERSION` discards the result cache automatically.

## `--full` takes longer

Expected. `--full` reloads the registry and re-runs every validator. Use it for releases and when in doubt; use the default or `--depth incremental` for fast feedback. The efficiency block of the report shows cache hits and time.

## Incremental or `--pr` without git

Incremental depth runs `git diff --name-only <base>` and `git ls-files --others`. Without a git repository (or with an unknown `--base`) the CLI prints `incremental depth needs a git repository; falling back to the full file set` (git may add its own usage text) and audits everything. With `--pr` the integrity check is then skipped with `test integrity check skipped: not a git repository`. `integrity check` run directly fails with exit 3 in that case. In CI, make sure the checkout has history for the base ref (`fetch-depth: 0` or fetch the base branch).

## Web runtime checks are BLOCKED (Playwright missing)

`runtime web` reports every check as BLOCKED with the instruction `npm install --save-dev playwright && npx playwright install chromium` (axe-core is optional). QualityGuard never installs tools. Check with `qualityguard runtime detect`. Other BLOCKED causes: `--allow-execute` missing, host not on the allowlist (only localhost, 127.0.0.1 and ::1 by default; `--allow-host` replaces the list), invalid URL. A BLOCKED rule maps to NEEDS_RUNTIME_TEST, never to PASS. In the same way a runtime FAIL is reported on the rule as NEEDS_RUNTIME_TEST with the failing evidence in the reason.

## `policies status` shows `never-reviewed` or `unreadable-by-sync`

Store policy coverage needs a human review recorded with `policies verify <id> --reviewer <name>`, after `policies sync` stored a fingerprint. When a page is script-rendered (little visible text in the fetched HTML), `verify` refuses unless `--attest`, which states that a person read the live page. Until then the report says store readiness cannot be claimed. `policies sync` only fetches Apple and Google documentation hosts; other hosts are recorded as `blocked-host`.

## Policy sources unreadable or stale in the report

The report lists "Unverified or stale compliance sources" when a source has no `verifiedOn` date or is older than `compliance.maxPolicyAgeDays` (default 90). This concerns the framework's own source registry; only a person verifying the page and updating `verifiedOn` removes it.

## Script-rendered policy pages

Several Apple and Google help pages render their content with JavaScript. A plain HTTP fetch sees only the shell, so the content hash does not reflect the real text. The sync flags these (`script-rendered`), and a verification of such a page is only recorded with an explicit attestation. Do not treat a fingerprint of such a page as proof that the page did not change.

## Integrations were skipped because files already exist

`integrate` and `skills install` never overwrite or remove things they do not own. Messages such as `skipped <skill>: <path> exists and is not managed by QualityGuard` or `skipped <file>: exists and is not managed by QualityGuard` mean an existing directory, a symlink that points elsewhere, or an instruction file that the manifest in `.qualityguard/integrations/<agent>.json` does not record. Move or delete the existing entry yourself and run again, or use `--skills-dir` to install elsewhere. For `CLAUDE.md` and `AGENTS.md` only the marked block `<!-- qualityguard:begin ... -->` to `<!-- qualityguard:end -->` is managed; text outside it is untouched.

## Remediation did not change anything

`fix` is a dry run unless both `--apply` and `--approve` are given (a notice is printed if only `--apply` is). Findings without a deterministic fixer show `no-fixer`, `advice-only`, `above-risk-limit` or `needs-approval` in the first column. Only six rules have fixers. See `docs/guides/remediation.md`.

## Rollback

`qualityguard rollback <path> <project>/.qualityguard/changes/<id>.json` restores each file only if its current content is exactly what the fix wrote. Files edited since are listed as `skipped (modified since)` and left alone; restore those through version control. Records are written by `fix --apply`; a manual edit made before the fix is part of the restored content, an edit made after is not overwritten.

## A FAIL was downgraded to UNVERIFIED

The finding's evidence did not verify: file missing, line beyond end of file, no line or quote supplied, or the quote does not appear within about 3 lines before to 2 lines after the cited line. The reason is appended to the observation as `[evidence check: ...]`. Fix the line and quote in the agent output and merge again. Rejected entries (invalid shape, unknown rule, path outside the project) are listed on stderr as `rejected finding <n>`.

## An accepted decision came back as open

Decisions are bound to the content hash of the cited file. After the file changes, the finding is reopened and the report says why. Record the decision again with `accept` if it still holds. Decisions on mandatory rules need `--evidence`.

## The overall status says "Insufficient verification"

No confirmed findings, but applicable rules were not verified (AI review, runtime or manual evidence pending). This is not a pass. Complete the agent audit, run runtime checks, or supply the manual evidence listed in the report.

## `audit` of a wrong path succeeds with nothing in it

A non-existent directory is discovered as empty. Check the path if the report shows no technologies.

## Config exceptions have no effect

Run `qualityguard config validate <file>`: exceptions for unknown rules, with a past expiry date, or on mandatory rules without `approvalEvidence` are reported as errors, and an audit only records them in the report. Also check that the file is passed with `--config`; it is not discovered automatically.
