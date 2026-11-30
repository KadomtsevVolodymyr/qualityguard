# Unit tests

Unit tests exercise pure logic and small units with few collaborators. Use this reference for any test that does not render UI, open a network connection, or touch a real database.

## Detect
- JavaScript and TypeScript: `*.test.ts`, `*.spec.ts`, Jest (`describe`, `it`, `expect`), Vitest (`vi.fn`, `vi.mock`).
- Python: `test_*.py`, `*_test.py`, pytest (`def test_`, `assert`, `pytest.raises`), `unittest.TestCase`.
- Dart: `*_test.dart` with `test(` and `expect(` from `package:test` or `flutter_test`.
- Go: `*_test.go` with `func Test...(t *testing.T)`, table tests.
- Swift: `XCTestCase` classes; Kotlin and Java: JUnit `@Test`; Ruby: RSpec `describe` and `it`.

## Check
- Each test has at least one assertion that states an expected value independently of the code under test (TQA-ASR-001, TQA-ASR-002).
- Boundary and invalid inputs are covered for validation and calculation code (TQA-MUT-001, TST-NEG-001).
- Pure functions are tested directly, not through mocks of their own helpers (TQA-MCK-001).
- Errors are asserted by type or message, not just "throws" (TQA-ASR-003).
- Numeric comparisons use exact minor units for money and an explicit tolerance for floats.

## Valid equivalents
- Table-driven or parameterized tests (`test.each`, `pytest.mark.parametrize`, Go table tests, JUnit `@ParameterizedTest`, RSpec `shared_examples`) that assert the same expectations per row.
- Property-based tests (`fast-check`, Hypothesis, `testing/quick`, `swift-check`) that assert invariants.
- Round-trip tests where comparing encode then decode with the original is the expectation.

## Typical findings
- Test that calls the function and asserts only that it returned without error.
- Assertion computed with the same function under test (tautology).
- `expect(result).toBeTruthy()` where a specific value is available.
- A test file that mocks every import, so the test verifies wiring only.
- A `try/except` around the call that swallows the failure the test was meant to observe.

## Mutation hints
- Mutate comparison operators (`<` to `<=`), arithmetic and rounding, early returns and default branches.
- Surviving mutants on these lines in pure logic are high-value findings (TQA-MUT-001, TQA-MUT-007).

## False positives
- Pure constants and data classes with no behavior need no logic assertions.
- Generated code, such as protobuf or JSON serializers, is covered by its generator's tests.
- Tests that assert a single trivial getter are low value, not broken; report them as low severity only.
- Helper functions tested only through their caller are fine when the caller's tests assert the outcome.

## Runner notes
- Jest and Vitest: `--coverage` and `--updateSnapshot` flags must not be used to satisfy a gate (see test-integrity-policy.md).
- pytest: `-p no:cacheprovider` is not a quality signal; check `--strict-markers` and skip markers instead.
- Go: `t.Skip` and build tags are integrity-relevant; check `-run` filters in CI configuration.
- XCTest: `XCTSkip` and disabled test plans count as skips for TST-SKP-001.
- JUnit: `@Disabled` and `assumeTrue` guards are skips.

## Measured inputs to request
- Test counts and skip counts from the inventory, plus per-file assertion counts if the inventory provides them. Otherwise mark NOT_CHECKED.

## Evidence to cite
- The test file and line, the production function and line, and the expectation that is missing or circular.
