# Test integrity policy

Inherited by every QualityGuard skill, adapter and remediation workflow.

When a production change makes a test fail, first investigate the production implementation and whether the existing expectation is still valid. Only then decide what to change.

Never do any of the following merely to make tests pass: delete or skip failing tests, disable suites, weaken or remove assertions, remove negative scenarios or regression protection, change expectations to match incorrect behavior, regenerate golden baselines or update snapshots automatically, raise timeouts or add arbitrary delays without finding the cause, mock away broken functionality, lower coverage thresholds, exclude problematic files from coverage.

Legitimate test changes need evidence: requirements intentionally changed, the expectation is demonstrably wrong, or maintainability improves without weakening regression protection. Visual baselines change only after the visual diff was inspected and the change justified.

QualityGuard enforces this: `qualityguard fix` refuses to modify test files, golden files and snapshots, and test-integrity violations are reported as findings.
