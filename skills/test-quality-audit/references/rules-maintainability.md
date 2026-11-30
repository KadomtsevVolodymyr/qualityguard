# maintainability: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-MNT-001 Tests do not couple to private implementation details
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Tests that reach into private members break on every refactor that keeps the public behavior unchanged.
Checks:
  - Find tests that access non-public members, internal state or reflection.
  - Check whether the same behavior can be asserted through the public interface.
Mode: ai-assisted. Look in: Python: obj._method, patch('module._private'); TypeScript: (obj as any).privateField, wrapper.vm and state access; Dart: @visibleForTesting members used by tests; Swift: @testable import reaching internal state; Kotlin: reflection with isAccessible = true; Go: same-package tests calling unexported helpers; RSpec: send(:private_method)
FAIL when:
  - Test calls a private helper and would break on a refactor that keeps public output
  - Test asserts a private cache field instead of the returned value
PASS/ACCEPT when:
  - Tests use the public interface
  - Internal access limited to documented seams
  - Documented injection seam
  - Access needed for a serialization format test
Exceptions:
  - Test seams intentionally exposed for injection and documented as such
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-001`

## TQA-MNT-002 Widget and element lookups survive layout refactors
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Lookups by position or nesting break when a wrapper is added, even though the user-visible behavior did not change.
Checks:
  - List finders that depend on tree position, element type or depth.
  - Check that a semantic alternative exists.
Mode: ai-assisted. Look in: Flutter: find.byType(...).at(, find.descendant chains, tester.widget<Container>(, find.byWidgetPredicate; Playwright and Cypress: nth-child chains, .eq(2) after a class selector, XPath positional indexes; XCUITest: element(boundBy:); Espresso: onChildView chains with withIndex; Testing Library: querySelector chains
FAIL when:
  - Button found through nth-child of three nested wrappers
  - Flutter finder relies on the index of the third Container
PASS/ACCEPT when:
  - Finders use keys, roles, labels or test ids
  - Ordered list item lookup where order is the behavior
Exceptions:
  - Positional lookup of list items where order is the behavior
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-002`

## TQA-MNT-003 Duplicated test scenarios are consolidated
low | recommendation | fix risk trivial | autofix none | requires: automatedTests
Intent: Copy-pasted tests multiply maintenance cost and let one fix leave the copies behind.
Checks:
  - Group test cases by the production branch they exercise.
  - Check for near-identical bodies that differ only in input values.
Mode: ai-assisted. Look in: Near-identical it(, test(, testWidgets( titles in one file; @ParameterizedTest absent where loops repeat assertions; pytest test_ functions with identical bodies; @Test methods with the same body; RSpec it blocks with the same expectations; for or forEach loops inside test bodies
FAIL when:
  - Eight tests differ only by one string constant with no table-driven form
PASS/ACCEPT when:
  - Input-only variants expressed as parameterized cases
  - Duplicates kept deliberately for platform runs
Exceptions:
  - Duplicates kept on purpose to run in different environments or platforms
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-003`

## TQA-MNT-004 Shared fixtures do not carry mutable state between tests
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A fixture object created once and mutated by one test changes what the next test sees, making failures depend on the test that ran before.
Checks:
  - Find fixtures created once per file or suite.
  - Check whether any test mutates them.
Mode: ai-assisted. Look in: Module-level let or var in test files, beforeAll assigning objects mutated in it, Dart setUpAll with mutable lists, JUnit static fields in test classes, pytest module-scoped fixtures returning mutable objects, XCTest class properties set once, Go TestMain global maps, RSpec before(:all) with instance variables
FAIL when:
  - A test appends to a module-level list that the next test reads
PASS/ACCEPT when:
  - Mutable fixtures created per test or reset
  - Read-only constant fixture
  - Fixture reset in teardown
Exceptions:
  - Read-only constants shared across tests
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-004`

## TQA-MNT-005 Selectors use stable hooks instead of localized copy or generated classes
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Selectors built from translatable text or hashed class names break when copy changes or the build regenerates styles.
Checks:
  - List selectors that target visible text or class names.
  - Check for an existing test id, role, key or accessibility identifier.
Mode: ai-assisted. Look in: Playwright getByText with UI copy, Cypress cy.contains with copy, Testing Library getByText on localized labels, CSS module hashed class names, Tailwind arbitrary class selectors, Flutter find.text with localized strings, XCUITest staticTexts with localized titles, Espresso withText, Compose onNodeWithText
FAIL when:
  - Login test clicks a Sign in text that differs per locale
  - Selector depends on a hashed CSS module class
PASS/ACCEPT when:
  - Selectors use stable test hooks
  - Role query with a stable accessible name in a fixed test locale
Exceptions:
  - Role-based queries with accessible names that the test sets in a fixed locale
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-005`

## TQA-MNT-006 Tests do not depend on the developer's machine
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Tests that assume a home directory, a fixed port, a local timezone or internet access pass on one laptop and fail everywhere else.
Checks:
  - Search tests for machine-specific paths, ports, hosts, timezones and locales.
  - Run the suite under a different timezone, locale and working directory.
Mode: runtime. Look in: Hardcoded localhost ports, /Users/ or C:\ paths, ~/ and os.homedir(), Platform.environment['HOME'], local DateTime constructors and toLocal, new Date().getTimezoneOffset(), TimeZone.getDefault(), unit tests calling external hosts
FAIL when:
  - Test reads a file under the user home directory
  - Date assertion passes only in UTC
PASS/ACCEPT when:
  - No machine-specific paths or ports
  - Suite passes under the changed environment
  - Config-injected values with defaults
  - Local server started by the test on a free port
Runtime check: Run the unit suite with TZ=Pacific/Kiritimati, LANG=de_DE.UTF-8, from a different working directory and with outbound network blocked; a failure that does not occur in the baseline run is a FAIL.
Exceptions:
  - Environment values injected through config with documented defaults
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-006`

## TQA-MNT-007 Slow tests are tagged and kept out of the fast unit job
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Browser, database and network tests mixed into the unit job make feedback slow and push developers to skip the suite.
Checks:
  - Identify tests that open browsers, databases, networks or sleep.
  - Check whether they are tagged and run in a separate job.
Mode: runtime. Look in: Tags: @Tags, @Tag('slow'), pytest.mark.integration, JUnit @Category, Jest and Vitest include globs, Flutter tags: in test(), Go build tags such as -tags=integration, RSpec :slow metadata; CI job names unit, integration, e2e
FAIL when:
  - Unit job starts a browser or a real database
  - Tests with I/O mixed into the fast suite with no tag
PASS/ACCEPT when:
  - I/O tests tagged and run separately
  - Unit job timings within the agreed threshold
  - In-memory fakes in the unit job
  - Integration tests in a separate tagged job
Runtime check: Run the unit subset with per-test timing (for example pytest --durations, Jest or Vitest verbose timing) and report tests above the agreed threshold that perform I/O without a tag.
Exceptions:
  - Small integration tests that the team agrees to keep in the unit job
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MNT-007`
