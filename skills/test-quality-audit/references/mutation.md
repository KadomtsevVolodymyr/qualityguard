# Mutation robustness

Mutation testing changes the production code in small ways (a mutant) and checks whether a test fails. A mutant that no test kills shows behavior the suite does not protect. Use this reference for TQA-MUT-* rules and for deciding whether a mutation run is measured or hypothetical.

## Measured mutation (preferred)
1. Ask the user for the test command that runs the relevant tests, and for consent to execute project code. Do not run without consent.
2. Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the module that owns the behavior. Scope to a file or directory; a whole-repo run is slow and noisy.
3. Record for the report: command, scope, total mutants, killed, survived, timed out, and the survivor list with file and line.
4. Map each survivor to a rule: validation (TQA-MUT-001), authorization (TQA-MUT-002), transitions (TQA-MUT-003), persistence (TQA-MUT-004), API status or fields (TQA-MUT-005), duplicates (TQA-MUT-006), payments (TQA-MUT-007), error handling (TQA-MUT-008), interactions (TQA-MUT-009).
5. Re-run only the affected scope after a test is added, to confirm the mutant is now killed.

## Hypothetical mutation analysis (when measured is not possible)
- Label every item HYPOTHETICAL in the report. Never merge with measured counts.
- Describe the mutant in one line: the line, the change (negate the condition, remove the call, return a default), and the expected failing test.
- Search the test files for a test that would fail. If none exists, mark the mutant as likely surviving, with the reasoning.
- Do not report a percentage of killed mutants. Report the count of mutants considered, and state that it is not a measurement.

## Mutant types to consider
- Negated or off-by-one comparisons (`<` to `<=`, `>` to `>=`).
- Removed guards and early returns; replaced return values (`true`, `null`, empty list, zero).
- Removed side-effect calls (save, send, emit, dispatch, log of audit events).
- Swapped arguments and constants (status codes, currency units, time windows).
- Removed `await` on async calls, which often survives when the test does not await either.

## Interpreting results
- A survivor in pure logic with a boundary in the test name is a strong signal (TQA-ASR-003 or TQA-MUT-007).
- A survivor in logging or cosmetic code is low severity.
- Equivalent mutants (same behavior) are not defects. Check the mutant before reporting it.
- Timeouts are not kills. Report them separately; do not raise the timeout to convert them (TQA-INT-004).
- A high kill rate on a small module does not prove the suite protects the feature. Pair it with the feature matrix (TQA-COV-001).

## Choosing scope and tools
- Scope to the changed files first, then the owning module of each critical feature.
- Flutter: mutate under `lib/` with the `flutter test` command for the matching test files.
- JavaScript and TypeScript: scope the command to the matching Jest or Vitest files.
- Python: scope to one package and its pytest selection.
- Native platforms: scope to one target and its test plan; device-based suites are often too slow for a full run.

## False positives
- Equivalent mutants and dead code.
- Survivors in generated code.
- Survivors that depend on an environment the run did not have (network, device, locale). Note the environment and mark NEEDS_RUNTIME_TEST.

## Evidence to cite
- MEASURED: the command, scope, counts and survivor file and line.
- HYPOTHETICAL: the file and line, the mutant description, and the test searched.
