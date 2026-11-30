---
name: test-quality-audit
description: Audits the quality of existing automated tests across unit, widget or component, golden or snapshot, integration, end-to-end, API contract, database, security and mutation dimensions. Detects weakened or deleted tests, meaningless assertions, brittle or flaky tests, mock drift and missing critical coverage. Use when reviewing a test suite, a test-related pull request, or before trusting a green build.
compatibility: Read-only by default. Needs the qualityguard CLI for measured inventory; mutation runs execute the project's test command only with explicit --allow-execute and user consent.
metadata:
  version: "0.1.0"
  rules: TQA-ASR-001 TQA-ASR-002 TQA-ASR-003 TQA-ASR-004 TQA-ASR-005 TQA-ASR-006 TQA-COV-001 TQA-COV-002 TQA-COV-003 TQA-COV-004 TQA-COV-005 TQA-COV-006 TQA-COV-007 TQA-COV-008 TQA-GLD-001 TQA-GLD-002 TQA-GLD-003 TQA-GLD-004 TQA-GLD-005 TQA-GLD-006 TQA-GLD-007 TQA-GLD-008 TQA-INT-001 TQA-INT-002 TQA-INT-003 TQA-INT-004 TQA-INT-005 TQA-INT-006 TQA-INT-007 TQA-INT-008 TQA-INT-009 TQA-MCK-001 TQA-MCK-002 TQA-MCK-003 TQA-MCK-004 TQA-MCK-005 TQA-MCK-006 TQA-MNT-001 TQA-MNT-002 TQA-MNT-003 TQA-MNT-004 TQA-MNT-005 TQA-MNT-006 TQA-MNT-007 TQA-MUT-001 TQA-MUT-002 TQA-MUT-003 TQA-MUT-004 TQA-MUT-005 TQA-MUT-006 TQA-MUT-007 TQA-MUT-008 TQA-MUT-009 TST-AST-001 TST-CTR-001 TST-FLK-001 TST-FLK-002 TST-INT-001 TST-ISO-001 TST-ISO-002 TST-ISO-003 TST-MCK-001 TST-MIG-001 TST-NEG-001 TST-REG-001 TST-REG-002 TST-REG-003 TST-SKP-001 TST-SMK-001 REG-XFT-001 REG-XFT-002 REG-XFT-003
---

# Test quality audit

## Purpose
Decide whether an existing test suite protects the behavior it claims to protect. Separate measured facts (counts, run results, mutation survivors) from AI judgment, and find integrity violations before anything else.

## Scope
Automated tests already in the repository: unit, widget or component, golden or snapshot, integration, end-to-end, API contract, database, security, accessibility, performance and mutation robustness. Test code is read and, when the user asks, executed. Production code and tests are not changed by this audit.

## Applicability
Run when the repository contains test files (`automatedTests` is detected). Rules that need a specific technology, such as golden tests or database tests, apply only when that technology is present. A test framework in the manifest alone is not evidence of active tests; count real test cases.

## Audit workflow
1. Measure first. Run `qualityguard tests inventory <path> --format json` and keep the output as measured metrics: frameworks, test counts by type, skipped and focused markers, golden or snapshot counts, mock counts, coverage gate values. If the command fails, record NOT_CHECKED for every measured metric and continue with reading only. Never estimate these numbers.
2. Read `references/test-integrity-policy.md` before opening any test to modify. Integrity rules (TQA-INT-*) run first, because a weakened suite makes every later result unreliable.
3. Identify the test types from the inventory and read the matching reference, one per type:
   - Unit and pure logic: `references/unit.md`
   - Widget, component and UI interaction: `references/widget-component.md`
   - Golden, screenshot and snapshot: `references/golden-snapshot.md`
   - Integration and end-to-end: `references/integration-e2e.md`
   - API and consumer contract: `references/api-contract.md`
   - Database and migrations: `references/database.md`
   - Security, accessibility and performance tests: `references/security-accessibility-performance.md`
4. Assess reliability and maintainability for all types with `references/maintainability-flakiness.md`.
5. Load each rule with `qualityguard rules explain <ID>` for the groups in scope. Assess COV (feature matrix), ASR (assertions), MCK (mocks), MNT (maintainability) and GLD (golden quality) by reading the test code and the production code it exercises. Record PASS, FAIL, NEEDS_RUNTIME_TEST, NOT_APPLICABLE or NOT_CHECKED for each.
6. Mutation robustness, in this order:
   - Measured: if the user agrees to run the test command, run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute`. Use the results for TQA-MUT-* as measured evidence. Follow `references/mutation.md`.
   - Hypothetical: if execution is not allowed or fails, perform mutation analysis by reasoning only. Label every such result HYPOTHETICAL in the report, and never present it as measured.
7. Build the report with `references/report-template.md`. Put measured metrics, AI assessments and hypothetical mutation analysis in separate sections.

## Evidence requirements
- Every FAIL cites a file and line, the test name or flow, and the observed problem. Never invent line numbers, counts or run results.
- Measured values come only from the inventory output or from a test run in this session, with the command recorded.
- AI assessments name what was read and what was not. A missing pattern is not a FAIL until the shared helper, base class and runner config were checked.
- Integrity findings need the diff or history that shows the change. Without history, record NOT_CHECKED for that part.
- Test output, paths with personal data and secrets are redacted in the report.

## False positives
- Shared base test classes, fixture helpers and runner configuration that already provide the behavior (automatic mock reset, global font loading, global timeouts).
- Intentional skips with a linked issue, and tests removed together with the feature they covered.
- Golden or snapshot updates for an intentional design change that is documented in the same change.
- Mocks that replace a paid or rate-limited external service with a separate contract test.
- Coverage exclusions for generated code.
- Assertions inside helpers that always run from the test body.

## Remediation constraints
- This audit is read-only. Do not edit tests, baselines, thresholds or production code while auditing.
- A recommended fix must keep the test's intent. Strengthening an assertion must not change the production behavior being asserted, and any change in expected behavior needs the product owner's confirmation.
- Never recommend disabling, skipping, excluding, retrying or loosening a test to make the audit or the build pass. Never recommend regenerating baselines without reviewing each diff.
- Changes to authentication, authorization, payment, API contract or database schema tests require explicit approval before editing.
- Mutation runs execute project code. Run them only with the user's consent and a command the user supplied or approved.

## Acceptance criteria
- The inventory was run, or its absence is recorded as NOT_CHECKED with the reason.
- Every in-scope rule has a result state and, for FAIL, evidence that meets the evidence requirements.
- Integrity rules were checked before any other result was reported.
- Mutation results are labeled MEASURED or HYPOTHETICAL, never mixed.
- The report follows `references/report-template.md` and has no fabricated numbers.

## Output format
Follow `references/report-template.md`. For each finding give: rule ID, result state, severity, confidence (high, medium, low), file and line, observed behavior, and the smallest recommended change. Keep measured metrics, AI assessments and hypothetical mutation analysis in three separate sections. Prioritize by severity, and list integrity violations first.

<!-- qualityguard:references:begin -->
## References
Open only what the audit plan names.
- references/audit-protocol.md: how to audit and prove findings.
- references/finding-format.md: required JSON output.
- references/rules-assertion-quality.md (6 rules): Strength of assertions
- references/rules-feature-coverage.md (8 rules): Feature-to-test coverage of critical behavior
- references/rules-golden-snapshot-quality.md (8 rules): Meaningful, deterministic goldens and snapshots
- references/rules-test-integrity.md (9 rules): Deleted, skipped or weakened tests and regenerated baselines
- references/rules-mock-quality.md (6 rules): Mock fidelity and excess
- references/rules-maintainability.md (7 rules): Brittleness, coupling and flakiness
- references/rules-mutation-robustness.md (9 rules): Whether tests would detect realistic regressions
- references/rules-existing-testing-rules.md (19 rules): General testing and regression-prevention rules
<!-- qualityguard:references:end -->
