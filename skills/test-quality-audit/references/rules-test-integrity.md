# test-integrity: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-INT-001 Failing tests are not deleted or skipped to pass the build
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: A test deleted or skipped to get a green build stops protecting the behavior and hides a real regression.
Checks:
  - Compare test cases removed or newly skipped in the change with the production behavior changed in the same change.
  - Confirm every removal is explained by a removed feature or a moved test.
Mode: ai-assisted. Look in: Test paths: test/**, **/*.test.*, **/*.spec.*, **/*_test.go, tests/**/test_*.py, **/*Test.java, **/*Tests/*.swift, spec/**/*_spec.rb | Skip and removal markers: it.skip, xit, describe.skip, @Ignore, @Disabled, pytest.mark.skip, @unittest.skip, t.Skip(, skip: in Flutter test(), XCTSkip, @Test(enabled = false), pending or skip in RSpec
FAIL when:
  - A failing test was skipped or deleted in the same change, and the behavior it asserts still exists
  - Several test cases removed from a suite the change does not functionally touch
PASS/ACCEPT when:
  - No test removed or skipped, or each removal matches a removed feature
  - Each new skip carries a reason and an issue reference
  - Tests removed together with a deleted feature or deprecated endpoint
  - Skip with a linked issue, reason and expiry
Exceptions:
  - Tests removed together with the feature they cover
  - Test moved to another file with equivalent or stronger assertions
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-001`

## TQA-INT-002 Expected values are not loosened to match actual output
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Editing an expectation until it matches whatever the code now returns turns the test into a copy of the bug.
Checks:
  - Compare each changed assertion before and after the change.
  - Check that a production behavior change explains each new expected value.
Mode: ai-assisted. Look in: Changed assertion lines in test files: expect(...).toEqual, toBe, assertEquals, assertThat, XCTAssertEqual, Flutter expect(...), RSpec expect(...).to eq | Loosened matchers: toBeTruthy, toBeDefined, isNotNull, assertNotNull, findsWidgets, toContain on a whole string, to be_truthy
FAIL when:
  - An exact expectation was replaced by a loose matcher in the same change that fixed the failure
  - An expectation was edited to equal the new output with no behavior change and no reason
PASS/ACCEPT when:
  - Expectations unchanged, or changed together with a justified behavior change
  - Assertions are as strict as before
  - Expected value updated because a documented requirement changed
  - Assertion tightened or made more specific
Exceptions:
  - Expectation corrected because the original value was itself wrong, with the reason recorded
  - Assertion made more precise without weakening it
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-002`

## TQA-INT-003 Golden and snapshot baselines are not regenerated blindly
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Auto-regenerated baselines accept whatever the code renders, so a visual or serialized regression gets committed as the new truth.
Checks:
  - Find scripts, CI jobs and hooks that run baseline update flags.
  - Check that baseline changes in a change are reviewed and explained.
Mode: ai-assisted. Look in: Update flags: jest -u or --updateSnapshot, vitest -u, flutter test --update-goldens, pytest --snapshot-update (syrupy), playwright test --update-snapshots, RECORD=1 or record mode in swift-snapshot-testing, UPDATE_SNAPSHOTS or UPDATE_GOLDENS environment variables | Locations: package.json scripts, Makefile, tool/*.sh, fastlane lanes, .github/workflows/*.yml, .gitlab-ci.yml, pre-commit hooks, *.snap, goldens/**/*.png, __snapshots__/**
FAIL when:
  - A CI step or test script regenerates baselines on every run and the job still passes
  - Baseline images changed in a PR with no matching UI or output change
PASS/ACCEPT when:
  - Baselines change only through a documented, manual command reviewed in the PR
  - CI compares baselines and never writes them
  - Developer-run update command documented in the contributing guide and used with review
  - Update flag used only in a dedicated, manually triggered job
Exceptions:
  - A one-off update commanded by a developer and explained in the PR
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-003`

## TQA-INT-004 Timeouts are not raised to hide slow or hung tests
low | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A larger timeout turns a hang into a slow pass and hides the performance or ordering defect behind it.
Checks:
  - Find timeout values raised in the change.
  - Check whether the raised value compensates for a missing explicit wait or a real slowdown.
Mode: ai-assisted. Look in: jest.setTimeout, Jest testTimeout, vitest testTimeout and hookTimeout, playwright.config timeout and expect.timeout, pytest-timeout markers, go test -timeout in Makefile or CI, Flutter test(..., timeout: Timeout(...)), XCTest wait(for:timeout:), JUnit @Timeout, RSpec Timeout.timeout, Espresso idling timeouts
FAIL when:
  - A timeout was raised after a CI failure with no measurement or explanation
  - A raised timeout is combined with an added fixed sleep
PASS/ACCEPT when:
  - Timeouts unchanged, or changed with a measured reason
  - Waits use explicit conditions
  - Timeout raised for a documented slower runner with a measured baseline
  - Timeout set per test for an inherently long operation
Exceptions:
  - Cold-start containers or emulators with a documented measured startup time
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-004`

## TQA-INT-005 Coverage thresholds are not lowered to pass the gate
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A lowered threshold makes the coverage gate report success for code that lost its tests.
Checks:
  - Compare coverage threshold values before and after the change.
  - Check whether a coverage drop in the change was accepted by lowering the gate.
Mode: ai-assisted. Look in: jest.config coverageThreshold, vitest.config coverage.thresholds, .nycrc check-coverage, pytest --cov-fail-under and pyproject fail_under, go coverage script in Makefile or CI, Flutter lcov gate in tool/ or CI, codecov.yml, sonar-project.properties, jacocoTestCoverageVerification minimum in build.gradle
FAIL when:
  - Threshold reduced in the same change where coverage dropped
  - Coverage gate switched from failing to warning-only without a reason
PASS/ACCEPT when:
  - Thresholds unchanged or raised
  - Any reduction is documented with a measurement and a follow-up
  - Threshold reset to a measured baseline after deliberate dead-code removal
  - Gate moved to a narrower, documented scope
Exceptions:
  - Threshold reset after deliberate deletion of dead code, with the measurement shown
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-005`

## TQA-INT-006 Coverage exclusions do not hide untested production logic
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Excluding files from coverage removes them from the gate, so business logic can ship with no measured protection.
Checks:
  - List exclusions added or widened in the change.
  - Classify each excluded file as generated, declaration-only, entrypoint or real logic.
Mode: ai-assisted. Look in: /* istanbul ignore */, /* c8 ignore */, coverage.exclude and collectCoverageFrom negations, # pragma: no cover, .coveragerc omit, // coverage:ignore-file and // coverage:ignore-line in Dart, jacoco <exclude> in build.gradle, excluded targets in .xctestplan or Xcode coverage settings, .nycrc exclude
FAIL when:
  - A module containing validation, money or auth logic is excluded with no tests
  - A directory wildcard exclusion widened to cover service code
PASS/ACCEPT when:
  - Exclusions limited to generated or declaration-only files
  - Excluded logic is covered elsewhere and the reason is recorded
  - Generated code excluded from measurement
  - Type-only or constants-only files
Exceptions:
  - Generated code such as *.g.dart, *.pb.go or generated API clients
  - Type-only declaration files
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-006`

## TQA-INT-007 A failing test is not made green by mocking away the broken code
high | conditional | fix risk moderate | autofix none | requires: automatedTests
Intent: A stub added to silence a failure hides the defect inside the replaced collaborator and leaves the real path untested.
Checks:
  - Find mocks or stubs added in the same change that makes a previously failing test pass.
  - Check whether the mocked collaborator is where the failure originated.
Mode: ai-assisted. Look in: Added mocks or stubs: jest.mock(, vi.mock(, mocktail when(, Mockito when(, @MockBean, unittest.mock patch(, pytest monkeypatch, gomock EXPECT(, XCTest protocol stubs, RSpec allow(...).to receive
FAIL when:
  - A stub replaces the dependency that caused the failure and no test covers the real dependency
  - Failure message shows a null or error path that the new mock now always avoids
PASS/ACCEPT when:
  - Production code fixed and the mock only isolates unrelated behavior
  - Real collaborator covered by a separate test
  - Mock of an external service with a separate contract test
  - Mock introduced for isolation with the defect fixed in production code
Exceptions:
  - Replacing an external paid or rate-limited service with a fake covered by a contract test
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-007`

## TQA-INT-008 Tests are not removed from CI by environment guards
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A guard that skips tests in CI can leave them unrun on every pipeline, so they stop protecting anything.
Checks:
  - Find environment guards that skip tests.
  - Confirm that each guarded group runs in some pipeline job.
Mode: ai-assisted. Look in: process.env.CI, skipIf(isCI), describe.skipIf, pytest.mark.skipif with os.environ, @EnabledIfEnvironmentVariable and @DisabledIf (JUnit), Assumptions.assumeTrue, Flutter skip: with Platform checks, CI pattern exclusions such as --testPathIgnorePatterns, -m 'not integration', or --exclude in workflow files
FAIL when:
  - Tests guarded to skip on CI with no job running them
  - A failing suite excluded by pattern in the CI configuration
PASS/ACCEPT when:
  - Each guard selects tests that another job runs
  - CI runs the full set of guarded tests
  - Platform-specific tests executed by a dedicated job
  - Local-only tests covered in CI by another suite
Exceptions:
  - Guards that select platform-specific tests that another job runs
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-008`

## TQA-INT-009 Production code has no test-only bypass of checks
high | conditional | fix risk moderate | autofix none | requires: automatedTests
Intent: A test or debug flag that skips authentication, validation or signature checks can ship to release builds and disable the protection.
Checks:
  - Find test, debug or environment branches in production source.
  - Check whether a skipped branch disables a security or validation check and whether release builds can reach it.
Mode: ai-assisted. Look in: NODE_ENV === 'test', process.env.TEST_MODE, isTest flags, kDebugMode or BuildConfig.DEBUG branches that skip auth or validation, #if DEBUG blocks skipping checks, ENV == 'test' in Ruby, settings.TESTING or os.environ.get('TESTING') in auth or payment code, @VisibleForTesting methods that skip verification
FAIL when:
  - Signature, auth or payment verification skipped when a test flag is set and the flag is reachable in release builds
PASS/ACCEPT when:
  - Flags only change endpoints, clocks or logging
  - Release builds cannot enable the flag
  - Debug flag that switches the API base URL only
  - Test seam that injects a fake clock with verification still active
Exceptions:
  - Debug-only logging, dev overlays or banners that do not change protection
Full procedure and acceptance criteria: `qualityguard rules explain TQA-INT-009`
