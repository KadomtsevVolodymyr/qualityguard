# Security, accessibility and performance tests

These tests check properties beyond feature behavior: access control, input handling, accessible semantics, and response time or resource use. Use this reference when such tests exist, and to decide which properties the suite should check but does not.

## Detect
- Security: OWASP ZAP or Burp scans in CI, `semgrep` or `bandit` runs with test configs, tests named with `xss`, `sqli`, `csrf`, `auth`, `injection`; Helmet header assertions in Supertest.
- Accessibility: `axe-core` with `@axe-core/playwright` or `jest-axe`, `pa11y`, Flutter `meetsGuideline` and `androidTapTargetGuideline`, `labelTapTargetGuideline`, XCUITest accessibility audits (`performAccessibilityAudit`), Espresso `AccessibilityChecks`, Compose `enableAccessibilityChecks`.
- Performance: Lighthouse CI budgets, `k6` or `artillery` scripts, Flutter `integration_test` with `traceAction`, XCTest `measure` blocks, JMH, Go `testing.B` benchmarks, pytest-benchmark.

## Check
- Security: authorization denial, injection payloads rejected, secrets not logged, security headers asserted for web responses (TQA-COV-008, TQA-MUT-002).
- Security tests do not disable the protection they test (TQA-INT-009 interaction).
- Accessibility: automated audits run on each screen with interactive controls, and failures are not suppressed with broad rule disables.
- Accessibility: touch targets and labels asserted where the platform guideline applies (see the matching accessibility skills).
- Performance: budgets are fixed values from a documented baseline, and the test runs on a pinned environment (TQA-GLD-008 pattern).
- Performance tests do not run in the unit job (TQA-MNT-007).

## Valid equivalents
- A dependency or header check in a lint-like test (for example Helmet config asserted in unit tests) instead of a full scan.
- Axe checks with a documented, reviewed list of excluded rules tied to a known design limitation with an issue reference.
- Benchmarks reporting trends in a dashboard, with a regression threshold recorded in the repository.
- Lighthouse budgets set per page type with an explanation.

## Typical findings
- axe run with `disableRules(['color-contrast'])` and no reason.
- Security test sends a payload and asserts only that the request did not crash.
- Performance test asserts `duration < 60000` on a 10-item list, so it never fails.
- Accessibility test checks that the page loads, not that the labels exist.
- Benchmark runs on a laptop with power saving on, and the budget was set from that machine.

## Mutation hints
- Remove the escaping call or the header middleware and check that a test fails. Report survivors as HYPOTHETICAL unless measured.

## False positives
- Scans that run in a separate security pipeline with its own reports, when the repository test defers to it.
- Disabled axe rules that a reviewer accepted for a documented reason.
- Performance tests that are intentionally smoke-level and labelled as such.

## Runner notes
- `jest-axe` and `@axe-core/playwright`: check the `rules` and `exclude` options for silent suppression.
- Flutter `meetsGuideline`: a passing run with no semantics on the screen is not a pass; check that the screen has semantics.
- Benchmarks: compare against a recorded baseline on the same environment only.

## Evidence to cite
- Test file and line, the security or accessibility rule or budget, and the input, control or measurement it does or does not cover. Mark any numeric budget as configured, not measured, unless a run exists.
