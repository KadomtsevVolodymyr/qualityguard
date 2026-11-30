# Test quality report

The `test-quality-audit` skill assesses whether a project's automated tests protect the behavior they claim to protect. The report it produces follows `skills/test-quality-audit/references/report-template.md`. This page explains what is measured by code and what is AI judgment.

## Inputs

| Source | Command | Nature |
| --- | --- | --- |
| Test inventory | `qualityguard tests inventory <path>` (or `audit --with-tests`, which `--pr` and `--depth release` imply) | Measured by static counting |
| Mutation run | `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute [--max <n>]`; feed to the report with `audit --mutation-report <file>` | Measured by execution |
| Integrity check | `qualityguard integrity check <path> [--base <ref>]` or `audit --pr` | Heuristic diff analysis; needs git |
| Test execution | Your own test command run in the session | Measured; record the command |
| Rule assessment | TQA rules (72 in the skill: assertion quality, feature coverage, golden and snapshot quality, test integrity, mock quality, maintainability, mutation robustness, existing testing rules) | AI assessment with file and line evidence |

## What the inventory measures

Per test file: detected test types (unit, widget-component, golden, snapshot, integration, e2e, api, database), number of tests and assertions, tests without assertions, mock references, skipped and focused markers, hard-coded delays, unseeded randomness, snapshot and golden counts. Frameworks are detected from imports and configuration (flutter_test, integration_test, mocktail, mockito, jest, vitest, testing-library, playwright, cypress, pytest, XCTest, junit, espresso, go testing, rspec). Test churn is derived from git history when available.

These are counts of textual markers. They are not execution results, they do not prove that assertions are meaningful, and generated or unusually structured tests may be miscounted. Test files are recognized by path and name patterns (`test/`, `__tests__/`, `*_test.dart`, `*.test.ts`, `*.spec.ts`, `test_*.py`, and similar).

## What mutation testing measures

`tests mutate` copies the project to a temporary directory, checks that the test command passes on the copy, then applies one simple operator mutation at a time (for example `===` to `!==`, `&&` to `||`, `true` to `false`) to non-test source files and reruns the command. Mutants are sampled evenly (default 20). A mutant is killed when the command fails or times out and survives when it passes. The score is killed over total. It is a small sample, survivors can be equivalent mutants, and a failed baseline means no mutants run (score null). When mutation was not run, any mutation analysis in the report must be labelled hypothetical.

## Measured versus AI-assessed

The report keeps them apart:

- Measured values come from commands and are reported with the command. They are never estimated.
- AI assessments are findings with evidence: file, line and a verbatim quote that the CLI verifies on merge. A claim without verifiable evidence becomes UNVERIFIED.
- Anything that could not be established is written as not measured or not checked, with the reason. A missing history means integrity is "not checked", not "no violations".
- Do not report test counts, coverage percentages or file lengths as defects by themselves (Sufficiency Policy).

## Producing the report

1. Run the inventory and, with the user's consent, the test command and mutation run.
2. Run the integrity check first; a weakened suite makes other results unreliable.
3. Assess the rules by topic, reading the relevant `references/*.md` of the skill and the production code each test exercises.
4. Merge findings: `qualityguard audit <path> --with-tests --agent-findings findings.json [--mutation-report mutation.json]`. The HTML report then has a test-quality section containing the inventory and mutation data.
5. Write the narrative report from the template, with all sections, marking each as measured, AI assessment, hypothetical or not checked.

Known limits: the inventory is pattern-based and does not run tests; there is no coverage measurement in the CLI (coverage gates are only looked for in configuration and in diffs); mutation uses a fixed small operator set.
