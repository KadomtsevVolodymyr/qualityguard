# existing-testing-rules: rule instructions

Generated from the rule registry. Do not edit by hand.

## TST-AST-001 Tests contain meaningful assertions
medium | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Tests that execute code without asserting behavior give false confidence.
Checks:
  - Search for tests with no assertions, tautological assertions or caught-and-ignored failures.
Mode: ai-assisted. Look in: **/*.{test,spec}.{ts,tsx,js,jsx} | **/*_test.{dart,go} | **/test_*.py | **/*Test.{java,kt,swift} | **/test/**, **/tests/**, **/__tests__/** | assertion calls: expect, assert, should, XCTAssert, verify, Assert.that
FAIL when:
  - Test body executes code and has no expect, assert or verify call
  - Assertion is a tautology such as expect(true).toBe(true) or assert True
  - Error is caught around the code under test and no assertion follows
PASS/ACCEPT when:
  - Each test asserts a concrete observable outcome such as a return value, a state change or a thrown error
  - Smoke tests that assert only that no exception is thrown, documented as the intent (per exceptions)
  - Assertions inside shared helper functions or custom matchers called by the test
Exceptions:
  - Smoke tests that assert no exception by design.
Full procedure and acceptance criteria: `qualityguard rules explain TST-AST-001`

## TST-CTR-001 Consumer contract tests for service boundaries
medium | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Services deployed independently need an automated check that interfaces still match.
Checks:
  - Check producers and consumers share verified contracts or schema checks.
Mode: ai-assisted. Look in: **/*.{pact.json,pact} | pact, Pact, consumer contract, contract test folders | OpenAPI or Swagger specs: openapi.yaml, openapi.json, swagger.json | protobuf files: *.proto and buf.yaml; GraphQL schema snapshots | CI steps: pact-broker can-i-deploy, buf breaking, oasdiff, schema diff
FAIL when:
  - Services call each other with no contract or spec, and CI has no compatibility check
  - Producer changes an interface and no consumer or spec check runs before release
PASS/ACCEPT when:
  - Producer and consumer verify a shared contract in CI, and an incompatible change fails the build
  - Monorepo with atomic deploys and type-checked shared clients (per exceptions)
  - Shared generated client produced from the same spec as the server
Exceptions:
  - Monorepo with atomic deploys and type-checked clients.
Full procedure and acceptance criteria: `qualityguard rules explain TST-CTR-001`

## TST-FLK-001 No sleep-based synchronization in tests
medium | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Fixed sleeps make tests slow and flaky.
Checks:
  - Search tests for arbitrary sleeps and replace with polling on conditions or deterministic hooks.
Mode: ai-assisted. Look in: **/test/**, **/tests/**, **/__tests__/**, **/*_test.*, **/*.spec.*, **/*.test.* | sleep calls: sleep(, Thread.sleep, time.sleep, await sleep, Future.delayed, Task.sleep, usleep, setTimeout inside tests | fake clock utilities: fake_async, jest.useFakeTimers, freezegun, injected clock
FAIL when:
  - A fixed sleep waits for asynchronous work to finish before an assertion runs
PASS/ACCEPT when:
  - Tests wait on an observable condition with a timeout, through polling, awaiting the event, or fake timers
  - Sleep used to test real timeout or backoff behavior (per exceptions)
  - Delay advanced through a fake clock or fake timers
Runtime check: Run each replaced test about 20 times in a loop and confirm stable results after the fixed sleep is removed.
Exceptions:
  - Tests of real timeout behavior.
Full procedure and acceptance criteria: `qualityguard rules explain TST-FLK-001`

## TST-FLK-002 Flaky tests are tracked and quarantined
medium | recommendation | fix risk moderate | autofix none | requires: automatedTests
Intent: Ignored flakiness trains developers to dismiss red builds.
Checks:
  - Check there is a process to identify, label and fix or quarantine flaky tests.
Mode: ai-assisted. Look in: flake markers: @flaky, flaky, quarantine, @Quarantine, skipFlaky, tags named flaky | retry settings: retries in playwright or jest config, rerunFailures, pytest-rerunfailures, flutter test retry, CI retry steps | quarantine lists or files in the repository | CI workflow files that run tests and whether they report retried runs
FAIL when:
  - Retries or skips hide failures and carry no label, owner or issue
  - Known flaky tests run in the blocking pipeline with no quarantine path
PASS/ACCEPT when:
  - Flaky tests are labelled with an owner and issue, and are quarantined or fixed without blocking unrelated changes
  - CI platform flake analytics that report flake rate and owner automatically
  - Suite with no observed flakiness (per exceptions)
Human evidence needed: CI flake report for the last 30 days, when flake analytics are kept outside the repository.
Exceptions:
  - Small suites with no observed flakiness.
Full procedure and acceptance criteria: `qualityguard rules explain TST-FLK-002`

## TST-INT-001 Integration tests for data access queries
medium | recommendation | fix risk moderate | autofix none | requires: none | confirm: Project has a data-access layer with custom queries, transactions or constraints
Intent: Query behavior, constraints and transactions are poorly validated by mocks.
Checks:
  - Check repositories are tested against a real engine or emulator including constraint violations.
Mode: ai-assisted. Look in: repository, dao, store or query files with custom SQL or query builder calls | testcontainers usage, docker-compose test services, in-memory sqlite setup | Firestore emulator or mongodb-memory-server configuration | test files that construct the repository with a mocked client
FAIL when:
  - Repository logic is tested only with a mocked database client
  - No test exercises a unique or foreign key constraint or a transaction boundary
PASS/ACCEPT when:
  - Repository tests run against a real engine or emulator and cover constraint violations
  - Thin ORM calls with no custom query logic (per exceptions)
  - Emulator-based tests, for example a Firestore emulator
Exceptions:
  - Thin ORM calls with no custom queries.
Full procedure and acceptance criteria: `qualityguard rules explain TST-INT-001`

## TST-ISO-001 Tests are order independent
medium | conditional | fix risk moderate | autofix none | requires: automatedTests
Intent: Hidden dependencies between tests break parallel runs and obscure failures.
Checks:
  - Check tests do not rely on state left by earlier tests and can run in random order.
Mode: ai-assisted. Look in: shared mutable state in test files: module-level variables, static fields, singletons, shared fixtures | beforeAll or setUpAll without matching reset in afterEach or tearDown | runner settings: jest --randomize, pytest-randomly, dart test --test-randomize-ordering-seed, runInBand or sequential flags | fixed ids or shared test database rows across tests
FAIL when:
  - A test reads data created by a previous test
  - A shared singleton is mutated and never reset between tests
PASS/ACCEPT when:
  - Each test creates and tears down its own state, and the suite passes in random or isolated order
  - Explicit ordered scenario suites (per exceptions)
  - Fixture setup that recreates the required state for each test
Runtime check: Run the suite with random ordering enabled, then run each test alone, and confirm the results do not change.
Exceptions:
  - Explicit ordered scenario suites.
Full procedure and acceptance criteria: `qualityguard rules explain TST-ISO-001`

## TST-ISO-002 Tests never touch production data or services
critical | conditional | fix risk moderate | autofix none | requires: automatedTests
Intent: A test pointed at production can corrupt or delete real data.
Checks:
  - Check test configuration uses dedicated databases, sandbox keys and refuses production hostnames.
Mode: ai-assisted. Look in: test bootstrap and config: setup files, conftest.py, jest setup, test config modules, .env.test or similar | database URLs, API base URLs and keys referenced from test code | production hostname strings in test code and fixtures | live key prefixes: sk_live_, pk_live_ in test files
FAIL when:
  - Test configuration uses a production database URL or a live key
  - No guard prevents tests from running against a production host
PASS/ACCEPT when:
  - Test bootstrap points only at local or dedicated test resources and aborts when production hostnames or live keys are present
  - Read-only synthetic probes designed to run against production (per exceptions)
  - Hostname check in the test bootstrap that aborts on production values
Runtime check: Run the test suite with a production-like hostname injected through the environment and confirm the bootstrap aborts before any request is sent.
Exceptions:
  - Read-only synthetic probes designed for production.
Full procedure and acceptance criteria: `qualityguard rules explain TST-ISO-002`

## TST-ISO-003 Deterministic time and randomness
medium | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Tests depending on wall clock or random seeds fail intermittently.
Checks:
  - Check clocks, UUIDs and random values are injectable or seeded in tests.
Mode: ai-assisted. Look in: wall-clock calls: DateTime.now, Date.now, new Date(), time.time, datetime.now, Instant.now, System.currentTimeMillis | randomness: Math.random, uuid generation, random.Random, Random(), rand.Next, UUID.randomUUID | clock injection or freezing: freezegun, jest.useFakeTimers, fake clock classes, seeded random generators
FAIL when:
  - A test asserts on the current date or a random value without fixing the clock or seed
  - Code under test calls the wall clock directly with no injection point
PASS/ACCEPT when:
  - Clock and random sources are injected or frozen in tests, and assertions do not depend on wall-clock time
  - Property-based tests that log their seed for reproduction
  - Logic under test that does not depend on time
Exceptions:
  - Property tests that log their seed.
Full procedure and acceptance criteria: `qualityguard rules explain TST-ISO-003`

## TST-MCK-001 Mocks do not replace the behavior under test
medium | recommendation | fix risk moderate | autofix none | requires: automatedTests
Intent: Over-mocked tests pass while the real integration is broken.
Checks:
  - Check data-access and serialization logic is tested against real or faithful implementations at least once.
Mode: ai-assisted. Look in: mock frameworks: jest.mock, vi.mock, unittest.mock, mockito, mocktail, mockk, sinon stubs | modules for data access, serialization, parsing and API clients | integration test folders or tags, and recorded HTTP fixtures
FAIL when:
  - A repository, serializer or parser is tested only with its own dependency mocked
PASS/ACCEPT when:
  - At least one test exercises the real database or protocol path for each such module
  - Pure unit logic with no I/O
  - Contract tests that verify the mock matches the real service
Exceptions:
  - Pure unit logic with no I/O.
Full procedure and acceptance criteria: `qualityguard rules explain TST-MCK-001`

## TST-MIG-001 Migrations tested on realistic data
high | recommendation | fix risk moderate | autofix none | requires: schemaMigrations
Intent: Migrations that pass on empty schemas can fail or lock on production-sized data.
Checks:
  - Check migrations run in CI against a schema snapshot and are rehearsed on representative data for risky changes.
Mode: ai-assisted. Look in: migration files: migrations/, db/migrate, alembic/versions, flyway V*.sql, prisma/migrations | risky statements: ALTER TABLE ... TYPE, CREATE INDEX without CONCURRENTLY, ADD COLUMN ... NOT NULL, DROP COLUMN, table rewrites | CI steps that run migrations against a database service container | rehearsal or timing notes in migration docs
FAIL when:
  - A risky migration has no test and no rehearsal record
  - CI never applies migrations to a database
PASS/ACCEPT when:
  - CI applies migrations to a real engine, and risky migrations have a rehearsal result with timing
  - Additive trivial migrations (per exceptions)
  - Provider branch-database preview used for the rehearsal
Human evidence needed: Rehearsal timing log for risky migrations on representative or production-sized data, when kept outside the repository.
Exceptions:
  - Additive trivial migrations.
Full procedure and acceptance criteria: `qualityguard rules explain TST-MIG-001`

## TST-NEG-001 Negative and boundary cases for validated inputs
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Validation code is mostly boundaries, which happy-path tests miss.
Checks:
  - Check validators have tests for empty, maximum, malformed and unauthorized inputs.
Mode: ai-assisted. Look in: validation code: validate, validator, zod, yup, Joi, class-validator, pydantic models, Bean Validation annotations, guard clauses | external input entry points: request handlers, form submit handlers, deep link parsers, file parsers | test files covering those validators
FAIL when:
  - A validator has only a happy-path test
  - An endpoint that accepts input has no test for over-length or malformed input
PASS/ACCEPT when:
  - Validators have tests for empty, boundary, malformed and unauthorized inputs
  - Trivial pass-through fields with no validation rule (per exceptions)
  - Property-based tests that cover the input domain
  - Repository with no automated tests at all: report TST-REG-002 once instead of every missing-scenario rule
Exceptions:
  - Trivial pass-through fields.
Full procedure and acceptance criteria: `qualityguard rules explain TST-NEG-001`

## TST-REG-001 Bug fixes ship with a regression test
medium | recommendation | fix risk low | autofix none | requires: none
Intent: A fix without a test lets the same defect return silently.
Checks:
  - Check each bug-fix change adds or updates a test that fails without the fix.
Mode: ai-assisted. Look in: bug-fix commits: commit messages containing fix, bugfix, hotfix or a defect issue reference | pull request or change descriptions that reference a defect issue | test files changed in the same commit or pull request as the fix
FAIL when:
  - A fix commit changes production code and adds or updates no test
PASS/ACCEPT when:
  - Each bug-fix change adds or updates a test that fails without the fix
  - Fixes to configuration or infrastructure with no testable code path (per exceptions)
  - Existing test strengthened to cover the failing case
Runtime check: Revert the fix locally, run the new test and confirm it fails; restore the fix and confirm it passes.
Exceptions:
  - Fixes to configuration or infrastructure with no testable code path.
Full procedure and acceptance criteria: `qualityguard rules explain TST-REG-001`

## TST-REG-002 Critical business paths have automated tests
high | recommendation | fix risk moderate | autofix none | requires: none
Intent: Payments, authorization and data-deletion flows deserve explicit protection.
Checks:
  - Identify critical flows and check each has at least one automated end-to-end or integration test.
Mode: ai-assisted. Look in: critical flow code: payment, checkout, subscription, refund, login, authorization, account deletion, data export, password reset | end-to-end and integration test folders: e2e, integration, cypress, playwright, integration_test, maestro, detox | test names that reference the flows
FAIL when:
  - A payment, authorization or data deletion flow has no automated test at any level
PASS/ACCEPT when:
  - Each identified critical flow has at least one automated end-to-end or integration test that asserts its outcome
  - Flow covered by a contract test or a higher-level suite that runs in CI
  - Prototype with no production users (per exceptions)
Exceptions:
  - Prototypes with no production users.
Full procedure and acceptance criteria: `qualityguard rules explain TST-REG-002`

## TST-REG-003 Coverage data used to find untested risk, not as a fixed quota
informational | optional | fix risk low | autofix none | requires: none
Intent: Coverage reports are useful for locating gaps, but arbitrary universal percentages encourage low-value tests.
Checks:
  - Check whether coverage output is reviewed for untested critical code rather than enforced as one fixed number for all code.
Mode: ai-assisted. Look in: coverage config: coverageThreshold in jest config, --cov-fail-under in pytest config, .coveragerc, codecov.yml, lcov or coverage output steps in CI | coverage gates in CI workflow files | risk-critical module folders such as payments, auth or permissions
FAIL when:
  - A global coverage percentage blocks merges with no documented rationale, and high-risk modules have no tests
PASS/ACCEPT when:
  - Coverage is reviewed for untested risky code, and any threshold has a justification in the repository
  - Team-chosen threshold with a documented risk rationale
  - Per-module thresholds tied to risk
Exceptions:
  - Teams with an agreed, evidence-based threshold.
Full procedure and acceptance criteria: `qualityguard rules explain TST-REG-003`

## TST-SKP-001 Skipped tests are tracked
low | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Permanently skipped tests are dead protection.
Checks:
  - Check skipped or disabled tests carry a reason and issue reference.
Mode: ai-assisted. Look in: skip markers: @Skip, skip:, xit(, it.skip, describe.skip, test.skip, @pytest.mark.skip, @unittest.skip, @Disabled, @Ignore, XCTSkip, skipIf | runner exclusion config that drops tests from runs | comments or marker arguments that reference issues
FAIL when:
  - A skipped test has no reason and no issue reference
  - A skip marker is added with no linked issue and no removal plan
PASS/ACCEPT when:
  - Every skipped test has a reason and an issue reference, or is conditional on a platform
  - Platform-conditional skips with an explicit condition (per exceptions)
  - Skip list reviewed on a schedule, with dated entries
Exceptions:
  - Platform-conditional skips.
Full procedure and acceptance criteria: `qualityguard rules explain TST-SKP-001`

## TST-SMK-001 Post-deploy smoke test
low | recommendation | fix risk moderate | autofix none | requires: none
Intent: A deployment can succeed technically while the application is broken.
Checks:
  - Check a minimal automated smoke test verifies critical endpoints after each deploy.
Mode: manual. Look in: deploy workflows in .github/workflows and deploy scripts | post-deploy steps: curl health checks, smoke, verify, post-deploy job names | health endpoints: /health, /healthz, /ready, /status routes | rollback steps triggered on failure
FAIL when:
  - Deploy job reports success after rollout with no post-deploy verification
  - Smoke step exists but its failure does not stop or roll back the release
PASS/ACCEPT when:
  - Post-deploy step checks health and a core path, and a failure halts or rolls back the release
  - Synthetic monitoring that runs equivalent checks right after deploy
  - Libraries with no deployment (per exceptions)
Runtime check: Deploy to a staging environment with a deliberately broken endpoint and confirm the workflow fails and the release is halted or rolled back.
Human evidence needed: Provide the post-deploy smoke or verification step (script, pipeline stage or checklist) if one exists outside this repository.
Exceptions:
  - Libraries with no deployment.
Full procedure and acceptance criteria: `qualityguard rules explain TST-SMK-001`

## REG-XFT-001 Shared component or theme change keeps existing consumers working
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Project defines shared widgets, design tokens or a global theme that more than one feature screen uses
Intent: A change to a shared widget, token or global style silently alters screens that were not part of the change.
Checks:
  - Identify shared widgets, theme tokens and global style files used by more than one feature folder
  - For each changed shared element, list its consumers and compare default values, sizes, states and removed or renamed parameters against them
  - Check a test, golden or snapshot covers at least one consumer of each changed shared element
Mode: ai-assisted. Look in: "**/*.{dart,tsx,jsx,vue,svelte,swift,kt,xml,css,scss}" | Theme files: ThemeData, theme.ts, tailwind.config.*, tokens.json, styles/*.css, values/themes.xml, Colors.xcassets | Shared folders: common, shared, widgets, components, ui, design_system, core/ui
FAIL when:
  - A changed default size, color or spacing alters existing consumers that were not updated
  - A renamed token or removed parameter leaves a consumer reference unresolved or falling back to an unstyled default
PASS/ACCEPT when:
  - Every consumer of changed shared elements keeps its behavior or is updated and covered by a test or snapshot
  - Additive optional parameter with unchanged defaults
  - Consumer updated in the same change and covered by a test or snapshot
Exceptions:
  - Projects with a single screen that uses the shared element
  - Purely additive changes where new optional parameters keep existing defaults
Full procedure and acceptance criteria: `qualityguard rules explain REG-XFT-001`

## REG-XFT-002 Data changed in one feature refreshes other screens showing it
medium | conditional | fix risk low | autofix none | requires: none | confirm: App keeps the same entity in shared state or cache that more than one screen displays
Intent: A write in one feature must not leave a stale copy on another screen until the app restarts.
Checks:
  - Identify shared state holders: providers, stores, singletons, blocs, view models, Redux slices or caches keyed by entity
  - For each write action (edit profile, change plan, update cart, change language), find the other screens that display the same entity
  - Check those screens subscribe to the shared state or reload after the write
  - Check screens kept in the navigation stack refresh the entity when they become visible again
Mode: runtime. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Dart: ChangeNotifier, Provider, Riverpod notifiers, Bloc or Cubit | JS/TS: Redux slices, Zustand, Pinia, Vuex, NgRx, React Query cache keys | Swift: ObservableObject, @Observable, EnvironmentObject | Android: shared ViewModel or repository exposing StateFlow or LiveData
FAIL when:
  - Profile name is edited but the account menu or header keeps the old name until the app restarts
  - Cart count shown on the tab bar does not change after an item is added on a detail screen
PASS/ACCEPT when:
  - Writes notify or invalidate every consumer of the same entity, and stacked screens refresh on return
  - Shared store with subscribers
  - Cache keyed by entity id with invalidation on write
Runtime check: Edit a field of an entity on one screen, then open every other screen that displays it without restarting the app and compare values.
Exceptions:
  - Screens that intentionally show a historical snapshot such as a receipt or an audit entry
Full procedure and acceptance criteria: `qualityguard rules explain REG-XFT-002`

## REG-XFT-003 Changes to shared helpers keep behavior for every caller
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Shared helper modules such as money, date, validation or parsing are imported by more than one feature
Intent: A small change in a shared helper such as rounding, null handling or parsing changes results in features that were never tested.
Checks:
  - Locate shared utility modules imported across features: money, date, phone, validation, parsing and permission helpers
  - For each changed function, list callers across features and the semantics that changed: rounding mode, null handling, default timezone, accepted characters, error type
  - Check at least one caller-level test covers each changed branch
Mode: ai-assisted. Look in: "**/{utils,util,helpers,shared,common,core,lib}/**/*.{dart,ts,tsx,js,swift,kt,py,go}" | Identifiers: formatMoney, roundAmount, parseDate, normalizePhone, validateEmail, toCents
FAIL when:
  - Rounding mode of a shared money helper changes, so totals differ on checkout and in invoices with no test covering either
  - Null handling changed in a shared parser and a feature that passes empty input now shows an error state
PASS/ACCEPT when:
  - Caller-visible behavior of each shared helper is unchanged, or every affected caller is updated and tested
  - Refactor with identical outputs covered by existing tests
  - New optional parameter with the old default preserved
Exceptions:
  - Pure refactors whose outputs are identical and verified by existing tests
Full procedure and acceptance criteria: `qualityguard rules explain REG-XFT-003`
