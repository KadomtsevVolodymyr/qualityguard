# Integration and end-to-end tests

Integration tests run several real components together, such as a service and its database. End-to-end tests drive the whole application through its UI or public API. Use this reference for Playwright, Cypress, Selenium, Detox, Maestro, XCUITest, Espresso, Patrol, `integration_test` in Flutter, and API-level tests with a running server.

## Detect
- Flutter: `integration_test/`, `IntegrationTestWidgetsFlutterBinding`, `patrol`.
- Web: `playwright.config.ts`, `*.spec.ts` under `e2e/`, `cypress/e2e/**`, `cypress.config.ts`.
- Mobile: `XCUITest` targets, `*UITests`, `androidTest/`, Espresso `onView`, Detox `e2e/*.test.js`, Maestro `*.yaml` flows.
- Backend: `tests/integration/`, Testcontainers usage, `docker-compose.test.yml`, Supertest `request(app)` against a live server.

## Check
- Critical journeys have at least one end-to-end test that asserts the outcome (TQA-COV-001).
- Interrupted and concurrent journeys are covered where the flow has intermediate state (TQA-COV-002, TQA-COV-003).
- Tests do not use production services or data (TST-ISO-002).
- Test data is created and removed per test or per run (TST-ISO-001).
- Network failure, timeout and permission-denied paths exist for the features that depend on them (TQA-COV-004, TQA-COV-006).
- Waits are explicit conditions, not fixed sleeps (TST-FLK-001).
- Slow suites are tagged and run in a separate job (TQA-MNT-007).

## Valid equivalents
- Playwright `expect(locator).toHaveText` with auto-waiting, and `page.waitForResponse` for a specific request.
- Cypress `cy.intercept` with an alias and `cy.wait('@alias')` for a request outcome.
- Testcontainers real Postgres for backend integration, instead of a mock.
- A UI test that checks outcome through a backend assertion, when the UI result is only a confirmation.
- A smoke test after deploy (TST-SMK-001) that is separate from functional E2E.

## Typical findings
- E2E test that checks the page title after clicking Submit, and never checks the saved record.
- `cy.wait(5000)` before an assertion.
- Integration test that runs against a shared staging database with leftover rows from other tests.
- Flutter `integration_test` that uses `pumpAndSettle` on a screen with an infinite animation, and times out (TQA-INT-004 pressure).
- Test skipped on CI with a guard and not run in any job (TQA-INT-008).

## Mutation hints
- In integration tests, mutation of the backend handler (status or write) should fail at least one E2E or integration test. Mutation runs for these suites are expensive; report them as HYPOTHETICAL unless the user agreed to run them.

## False positives
- Smoke tests that check reachability by design and are not functional tests.
- Tests of third-party sign-in that use a provider sandbox documented in the repository.
- Flows that are intentionally covered by a lower-level test, when the lower-level test asserts the same outcome.

## Runner notes
- Playwright: `retries` in config hides flakiness; check the retry count and trace reports (TQA-INT-004).
- Cypress: `cy.wait` with a fixed number and `{ force: true }` on clicks are integrity-relevant when they hide a real problem.
- XCUITest and Espresso: `waitForExistence` and `IdlingResource` are the correct waits.
- Detox and Maestro: check that synchronization is enabled rather than disabled per test.

## Evidence to cite
- Test file, test name, flow steps and the missing outcome assertion, plus the production route or screen that the flow reaches.
