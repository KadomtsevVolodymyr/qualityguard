# Test integrity policy

A test exists to protect behavior. Its job is to fail when the behavior breaks. This policy applies to every test change the audit reads or recommends.

## Order of operations before touching a test

1. Read the production code the failing or suspicious test exercises. Decide whether the code is wrong or the test is wrong.
2. Read the requirement or the acceptance criteria. Decide whether the expected value is correct.
3. Only after 1 and 2, decide whether a test change is needed. A test that fails because production code regressed must stay as it is.
4. If a test change is needed, record the evidence in the PR or report: what behavior changed, why the old expectation was wrong, and what new expectation replaces it.

## Forbidden actions merely to make a suite pass

- Deleting a failing test, or a test case, without a removed feature that explains it.
- Adding skip, pending, ignore, disabled or focus-exclusion markers to a failing test (`it.skip`, `xit`, `@Ignore`, `@Disabled`, `pytest.mark.skip`, `XCTSkip`, `skip:` in Flutter tests).
- Changing an expected value to equal the current output without a behavior change.
- Replacing an exact matcher with a looser one (truthy, not-null, contains, less-than) in the same change that fixed the failure.
- Regenerating golden or snapshot baselines (`-u`, `--update-goldens`, `--update-snapshots`, `UPDATE_SNAPSHOTS`) without reviewing each changed image or serialized value.
- Raising a timeout, retry count or wait duration without a measured reason.
- Lowering a coverage threshold, or adding a coverage exclusion, for code that lost its tests.
- Mocking or stubbing the component that caused the failure.
- Adding a test-only or debug-only branch to production code that skips authentication, validation, signature or payment checks.
- Guarding a test with an environment check (CI, platform, flag) so that no pipeline job runs it.
- Catching and ignoring the exception the test was written to observe.
- Marking a test flaky and retrying it until it passes.

## Allowed legitimate modifications, with evidence

Each allowed change needs the evidence listed. Without it, the change is a finding.

- Expectation corrected because the requirement changed: link the requirement or PR, and show the old and new values.
- Expectation corrected because the original was a mistake: show the reasoning from the spec, and that production behavior is correct.
- Test removed with its feature: show the feature deletion in the same change.
- Test moved or renamed with equivalent or stronger assertions: show the old and new assertion side by side.
- Skip added temporarily: a reason, a tracked issue reference and an expiry date. Tracked per TST-SKP-001.
- Flaky test fixed: show the root cause (timing, shared state, environment) and the fix. Replacing a fixed sleep with an explicit wait is allowed.
- Golden or snapshot updated for an intentional change: list the changed baselines, the design or output change that caused them, and a reviewer sign-off in the PR.
- Mock added for isolation: show that a separate test covers the real collaborator (contract or integration test).
- Threshold lowered after deliberate dead-code deletion: show the measured coverage before and after.
- Assertion strengthened: no evidence needed beyond the test itself, but the production behavior must still pass.

## Audit reporting rules

- Report integrity violations first, with the diff or history that shows the change.
- If no history is available, record NOT_CHECKED for the history part. Do not infer a deletion or a weakening from the current file alone.
- Do not assume intent. A removed assertion may be a refactor. State what changed and what the risk is.
- Never recommend a forbidden action as a fix, even to make an audit result pass.
- Any change to authentication, authorization, payment, API contract or database schema tests requires explicit approval.

## Relation to other policies

This policy extends `policies/modification-policy.md` (no automatic change to tests that protect business logic, security or contracts without approval) and `policies/evidence-policy.md` (no fabricated results, no claims without evidence). Where they conflict with this file, the stricter rule applies.
