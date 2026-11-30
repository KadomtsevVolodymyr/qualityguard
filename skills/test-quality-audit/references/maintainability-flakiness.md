# Maintainability and flakiness

A test suite that is flaky or expensive to change stops being trusted. This reference covers reliability and maintenance signals that apply to every test type. Use it after the type-specific reference for each test.

## Measured signals first
- Run the suite twice in the same environment if run access exists; a difference between runs is a reliability finding (NEEDS_RUNTIME_TEST otherwise).
- Use per-test durations from the runner's verbose or durations output. Report only values produced by a run.
- Count skipped and quarantined tests from the inventory. Quarantine without an owner is a finding (TST-FLK-002).

## Reliability checks
- No fixed sleeps. Replace with explicit waits for a condition (TST-FLK-001).
- No dependence on test order or shared mutable state (TST-ISO-001, TQA-MNT-004).
- No dependence on the wall clock, random seeds or time zone without injection (TST-ISO-003, TQA-MNT-006).
- No dependence on the developer's machine: absolute paths, home directories, fixed ports, locale defaults (TQA-MNT-006).
- Retries are counted and explained. A test that passes only on retry is flaky, not fixed (TQA-INT-004).
- Parallel safe: no writes to a shared file, port or database without isolation (TST-ISO-002).

## Maintainability checks
- Tests assert public behavior, not private members (TQA-MNT-001).
- Finders and selectors use stable hooks (TQA-MNT-002, TQA-MNT-005).
- Duplicated scenarios are parameterized (TQA-MNT-003).
- Slow I/O tests are tagged and separated from the fast suite (TQA-MNT-007).
- Shared helpers have their own tests or are simple enough to read in one screen.
- Fixtures are readable without opening five other files. Very large inline fixtures that hide the one field under test are a finding only when they make the assertion unclear.

## Common flaky patterns and their fixes
- Animation not settled: use `pumpAndSettle` with a bound, or `animations: 'disabled'` (see golden-snapshot.md).
- Async result read too early: await or use `findBy`, `waitFor`, `waitForExistence` (TQA-ASR-005).
- Network call to a real host: stub at the boundary with a recorded fixture that matches the current version (TQA-MCK-005).
- Port collision: bind to port zero and read the assigned port.
- Shared singleton: reset in teardown or inject per test.
- Timezone: pin `TZ` in the runner or inject a clock.

## Valid equivalents
- A retry policy documented with a count, a reason, and a tracked issue, used for a real external dependency that is known to be unstable.
- Long tests that are intentionally end-to-end and tagged.
- Shared fixtures that are read-only constants.

## False positives
- Timing tests that measure duration on purpose (performance tests), when a budget is documented.
- A single sleep that a library requires as a documented workaround, cited in a comment with the issue.
- Long helper files that are generated.

## Reporting
- Put each flaky test in the report with its run evidence (MEASURED) or mark the signal NEEDS_RUNTIME_TEST.
- Recommend the smallest fix that removes the nondeterminism. Do not recommend retries or skips as the fix.
- Maintainability findings are usually low to medium severity. Do not raise them above the level the evidence supports.

## Evidence to cite
- Test file and line for the sleep, shared state, finder or path; the run evidence for flakiness with the command used.
