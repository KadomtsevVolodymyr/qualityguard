# assertion-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-ASR-001 Assertions that never run are removed or fixed
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: An assertion inside an unexecuted branch, an unreturned promise or a callback that is never awaited passes regardless of the result.
Checks:
  - Find assertions inside conditionals, loops, callbacks and unreturned promises.
  - Check that each assertion is reached on every run of the test.
Mode: ai-assisted. Look in: expect inside if or try blocks, expect inside forEach or then callbacks without return, async tests without await, Dart test() returning Future without await, unawaited expectLater, Python assertions in except blocks, JUnit assertions in lambdas never executed, XCTest expectations never fulfilled or waited for, RSpec expectations in an each block over an empty list
FAIL when:
  - expect inside a catch block with no fail call, so a passing run never executes it
  - Promise-returning assertion in a forEach with no return
PASS/ACCEPT when:
  - All assertions reached and awaited
  - Assertion in a loop over a fixed, non-empty collection that the test asserts is non-empty first
Exceptions:
  - Assertions in a helper that is always called from the test body
Full procedure and acceptance criteria: `qualityguard rules explain TQA-ASR-001`

## TQA-ASR-002 Tautological assertions are replaced with real expectations
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: An assertion that compares a value to itself or to the input it was built from can never fail and only reports coverage.
Checks:
  - Find assertions whose expected value is derived from the actual value.
  - Check for literal true assertions and comparisons of a mock with itself.
Mode: ai-assisted. Look in: expect(x).toBe(x), expect(result).toEqual(result), assert True, assertTrue(true), XCTAssertTrue(true), expect(true).toBe(true), assert result == result, expect(mock).toBe(mock), toEqual computed by the same function under test
FAIL when:
  - Expected value computed by calling the function under test with the same input
  - assertTrue(true) remains after a refactor
PASS/ACCEPT when:
  - Expected values stated independently
  - Round-trip assertion against the original input
Exceptions:
  - Round-trip tests that compare encode-then-decode against the original input, which are legitimate
Full procedure and acceptance criteria: `qualityguard rules explain TQA-ASR-002`

## TQA-ASR-003 Over-broad assertions are narrowed to the expected value
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A matcher that accepts almost any value, such as truthy or a status below 500, lets wrong results through while the test stays green.
Checks:
  - Find truthiness, existence and range matchers used as the only check on a value.
  - Find error assertions that accept any error.
Mode: ai-assisted. Look in: toBeTruthy, toBeDefined, not.toBeNull, findsWidgets, findsOneWidget alone, assertNotNil, XCTAssertNotNil, assertNotNull, expect(res.status).toBeLessThan(500), status_code < 500, assert_response :success alone, toThrow() without error type, assertRaises(Exception), XCTAssertThrowsError without type
FAIL when:
  - Status assertion uses less-than 500 for a create endpoint that should return 201
  - Error test uses toThrow() with no type or message
PASS/ACCEPT when:
  - Assertions check specific values, shapes or error types
  - Existence check used as a precondition before a specific assertion
Exceptions:
  - Existence checks used as a precondition before a precise assertion
Full procedure and acceptance criteria: `qualityguard rules explain TQA-ASR-003`

## TQA-ASR-004 Tests verify outcomes, not only that a mock was called
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A test that only checks a mock was called passes even when the state the user sees is wrong.
Checks:
  - Find tests whose only assertions are mock call checks.
  - Check whether the resulting state or return value is asserted.
Mode: ai-assisted. Look in: toHaveBeenCalled, toHaveBeenCalledWith, verify(, Mockito verify, mocktail verify, mock.assert_called, mock.assert_called_once_with, MockK verify, XCTAssert on mock call arrays, RSpec expect(...).to have_received
FAIL when:
  - Save handler test only verifies repository.save was called and never checks the stored record
  - Payment test asserts gateway.charge called with no assertion on the order status
PASS/ACCEPT when:
  - Outcome asserted alongside interactions
  - Event emission test where the emitted event is the outcome
Exceptions:
  - Tests whose behavior is the interaction itself, such as an event being emitted
Full procedure and acceptance criteria: `qualityguard rules explain TQA-ASR-004`

## TQA-ASR-005 Assertions run after the action has completed
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Checking the UI or state before an async action settles passes against the old state and misses a broken result.
Checks:
  - Find assertions placed before awaited actions, pumps or waits.
  - Check that state is read after the action has finished.
Mode: ai-assisted. Look in: Flutter expect after tap without pump or pumpAndSettle, Playwright expect without await or without auto-waiting matchers, Testing Library getBy used right after an async action without findBy or waitFor, Cypress assertions on stale elements, Jest expect on a promise without await, pytest asserts on a future before awaiting, XCTest assertions before waitForExistence
FAIL when:
  - Flutter test taps submit and expects success text without pump
  - Testing Library getByText used immediately after a fetch that resolves later
PASS/ACCEPT when:
  - Assertions follow awaited or settled actions
  - Assertion explicitly checking a loading indicator before completion
Exceptions:
  - Assertions that intentionally check the loading state before completion
Full procedure and acceptance criteria: `qualityguard rules explain TQA-ASR-005`

## TQA-ASR-006 Logic is not verified only by a snapshot
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A snapshot of a computed value records whatever the code returns, so reviewers accept diffs without checking the logic.
Checks:
  - Find tests whose only assertion is a snapshot of a computed value.
  - Check whether an explicit expected value exists for the logic.
Mode: ai-assisted. Look in: toMatchSnapshot or toMatchInlineSnapshot on calculation results, syrupy snapshot on service output, Go golden files for pricing or totals, Flutter matchesGoldenFile on non-visual data, RSpec match_snapshot on computed records
FAIL when:
  - Tax calculation test asserts only a snapshot of the total
PASS/ACCEPT when:
  - Computed values asserted explicitly
  - Snapshot of a serialized wire format used as the contract
Exceptions:
  - Snapshots of rendered output where the rendering is the behavior
Full procedure and acceptance criteria: `qualityguard rules explain TQA-ASR-006`
