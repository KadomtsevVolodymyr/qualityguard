# Test quality report template

Use this structure for the test-quality section of an audit. Keep measured facts, AI assessments and hypothetical analysis in separate, labelled places. Never fabricate numbers: if a value was not measured, write "not measured" and say why.

## Labels

- **MEASURED**: produced by code in this session (`qualityguard tests inventory`, a test run, `qualityguard tests mutate`). Record the command.
- **AI ASSESSMENT**: your judgment from reading code. Name what you read and what you did not.
- **HYPOTHETICAL**: reasoning about what would happen, for example mutation analysis without running mutants. Never present it as measured.
- **NOT CHECKED / UNVERIFIED**: could not be established. Say what is missing.

## 1. Scope and method
- Audited path, date, commit if known.
- Commands run, and which sections rest on them.
- What was not read or not run (for example "test command was not executed").

## 2. Detected frameworks and tooling (MEASURED)
Frameworks from the inventory (for example flutter_test, jest, pytest), mocking libraries and golden or snapshot tooling. Coverage gates are read from configuration by the agent; the inventory does not report them.

## 3. Tests by type (MEASURED)
Table from the inventory: type (unit, widget-component, golden, snapshot, integration, e2e, api, database, other), test files, tests, assertions. The inventory counts by static pattern matching: it is a count of markers, not of executed tests. Totals for tests without assertions, skipped, focused, hard-coded delays, unseeded randomness, mock references.

## 4. Execution results (MEASURED, only if run)
Command, exit status, passed, failed, skipped, duration. If not run: "not executed".

## 5. Critical feature coverage matrix (AI ASSESSMENT)
One row per critical feature or journey (from `project-context.yaml` `criticalJourneys` or the code), with columns: feature, production location, tests that cover it (file and test name), positive case, negative case, edge case, verdict (covered, partial, uncovered, not assessed). Rules: TQA-COV-*.

## 6. Positive, negative and edge cases (AI ASSESSMENT)
Per area, which of the three are present and which are missing, with file references.

## 7. Assertion effectiveness (AI ASSESSMENT, with measured counts)
Tests without assertions (measured), weak or tautological assertions, assertions on implementation details, missing assertions on outcomes. Each FAIL cites file, line and a verbatim quote. Rules: TQA-ASR-*.

## 8. Regression protection (AI ASSESSMENT)
Would a realistic regression in the critical features fail a test? Name the scenario and the test that would catch it, or state that none would.

## 9. Mock quality (AI ASSESSMENT)
Mocks that replace the behavior under test, mocks without contract verification, over-specified interactions, shared fixtures hiding differences from production. Rules: TQA-MCK-*.

## 10. Reliability and flakiness (measured markers plus AI ASSESSMENT)
Hard-coded delays, unseeded randomness, order dependence, shared state, network or clock use (measured counts from the inventory; judgment on which matter).

## 11. Maintainability (AI ASSESSMENT)
Duplication, unclear names, brittle selectors, giant setup. Apply the Sufficiency Policy: do not report style preferences or test-count targets. Rules: TQA-MNT-*.

## 12. Golden and snapshot quality (MEASURED counts, AI ASSESSMENT)
Number of goldens and snapshots, whether they are reviewed, deterministic and meaningful, whether baselines changed in the audited change. Rules: TQA-GLD-*.

## 13. Mutation results
- **Measured** (only when `qualityguard tests mutate` ran): command, number of mutants, killed, survived, score (killed over total, not a project-wide guarantee), list of survivors with file, line and operator. State the sample size; mutants are a small sample of simple operator changes and a survivor may be an equivalent mutant.
- **Hypothetical** (when it was not run): the mutations you reasoned about and whether a test would likely catch them. Label every line HYPOTHETICAL.

## 14. Missing high-value tests (AI ASSESSMENT)
Prioritized list: the behavior, why it matters, the smallest test that would protect it, where it belongs. Only tests with real regression value; no coverage-percentage targets.

## 15. Low-value or redundant tests (AI ASSESSMENT)
Tests that assert nothing meaningful, duplicate others, or test the framework. Recommend removal only with justification and evidence; removal of a test is itself an integrity-sensitive change.

## 16. Test integrity violations (MEASURED when history exists)
From `qualityguard integrity check` or `audit --pr`: TQA-INT-001 to 008 findings with file, kind and whether justified. Without git history write "not checked: no history available" instead of "none found".

## 17. Prioritized recommendations
P0 to P3 list. Each item: finding or gap, evidence reference, smallest change, risk. Do not recommend editing tests merely to make a check pass.

## 18. Limitations
What the inventory cannot see (runtime behavior, generated tests, tests outside the scanned file patterns), what was not run, and which results are UNVERIFIED.
