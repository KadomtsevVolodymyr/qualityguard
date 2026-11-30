# mutation-robustness: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-MUT-001 Tests detect removal of input validation
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Validation that tests never exercise can be deleted without any test failing, letting invalid data reach storage or APIs.
Checks:
  - List validation rules in the unit under test.
  - Check that a test sends an invalid value for each rule and asserts a specific rejection.
Mode: runtime. Look in: Schemas and validators: zod, yup, joi, class-validator decorators, Pydantic validators, Django form clean methods, Flutter TextFormField validator closures, Kotlin require and check, Go validate functions, Rails validates and validates_presence_of, Swift guard statements in initializers
FAIL when:
  - Mutant that removes a length or format check survives because no test sends an invalid value
  - Tests send only valid input to the validated function
PASS/ACCEPT when:
  - Each rule has a rejection test asserting the specific error
  - Mutants on validation branches are killed
  - Validation enforced in a schema with its own rejection tests
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the module that owns the validation. Report killed and surviving mutants on validation lines.
Exceptions:
  - Validation enforced by a shared schema layer that has its own tested rejection path
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-001`

## TQA-MUT-002 Tests detect removed or inverted authorization checks
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Authorization logic without denial tests can be inverted or removed while every happy-path test stays green.
Checks:
  - List protected operations and their guard conditions.
  - Check for tests where the caller lacks permission and the test asserts denial.
Mode: runtime. Look in: Guards: requireAuth middleware, can( and authorize( calls, @PreAuthorize, @login_required, permission_required, Pundit policies, RLS policy tests, GoRouter redirect guards in Flutter, Go middleware.Auth, Express isAdmin checks, XCTAssertThrowsError around role checks
FAIL when:
  - Only owner or admin happy paths exist for a protected operation
  - Mutant replacing the policy result with true survives
PASS/ACCEPT when:
  - Denial test exists for each protected operation
  - Guard mutants are killed
  - Central policy module tested directly with denial cases
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the guard module. A surviving mutant that grants access is a FAIL.
Exceptions:
  - Authorization enforced by a central policy with its own denial tests
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-002`

## TQA-MUT-003 Tests detect broken state transitions
high | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: State machines with untested transitions allow illegal jumps, such as cancelled orders being shipped, without any failing test.
Checks:
  - List legal and illegal transitions from the state definition.
  - Check that tests assert the resulting state and at least some rejected transitions.
Mode: runtime. Look in: Redux reducers and createSlice, Bloc or Cubit emit calls, Riverpod notifiers, XState machines, Swift enums with transition functions, Kotlin sealed state classes, Go status constants with switch, Rails aasm or state_machines, Django FSMField transitions
FAIL when:
  - Mutant allows a transition from a terminal state and no test rejects it
  - Only the first state in a flow is tested
PASS/ACCEPT when:
  - Legal and illegal transitions asserted
  - Transition mutants are killed
  - Generated exhaustive transition test
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the transition module and record surviving mutants by transition.
Exceptions:
  - Transitions that are purely presentational and have no domain effect
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-003`

## TQA-MUT-004 Tests detect persistence writes that are never read back
high | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Tests that assert only the in-memory return value pass even when the record is never saved, causing silent data loss.
Checks:
  - Find writes in the unit under test.
  - Check that tests read back through the real store or a faithful fake.
Mode: runtime. Look in: Repositories and DAOs: save(, insert(, update(, upsert, Room @Insert, Core Data save(), SwiftData modelContext.save(), Drift into(, Hive put, SharedPreferences setString, Prisma create(, GORM Create(, Django save(), Flutter sqflite insert
FAIL when:
  - Mutant removing the write survives because the test asserts only the return value
PASS/ACCEPT when:
  - Write removal kills at least one test
  - Read-back assertion present
  - Write verified through a repository contract test against the real engine
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the repository module and list surviving write-call mutants.
Exceptions:
  - Pure caches with a tested cache-state assertion
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-004`

## TQA-MUT-005 Tests detect changed API status codes and response fields
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: An endpoint that returns the wrong status or drops a field breaks clients, and tests that only check the call did not throw cannot see it.
Checks:
  - List success and error status codes and response fields for each endpoint in scope.
  - Check that tests assert the status and the fields clients depend on.
Mode: runtime. Look in: Express res.status(, NestJS @HttpCode and @Get handlers, FastAPI response_model, Django Response(status=, Spring ResponseEntity, Go c.JSON(, Rails render status:, Retrofit and Ktor response parsing, Dio response.data mapping, URLSession Decodable models
FAIL when:
  - Mutant changing 201 to 200 survives because the test checks only that no exception was thrown
  - Dropped response field survives because the test never reads it
PASS/ACCEPT when:
  - Status and client-used fields asserted
  - Response mutants killed
  - Shape pinned by a consumer contract test
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the handler or serializer and record surviving status and field mutants.
Exceptions:
  - Endpoints explicitly marked internal with no client consumer
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-005`

## TQA-MUT-006 Tests detect missing protection against duplicate operations
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Duplicate charges, duplicate records and duplicate messages reach users when the protection against repeats is removed and no test repeats the call.
Checks:
  - List operations that create, charge, send or enqueue.
  - Check for a test that repeats the call and asserts a single effect.
Mode: runtime. Look in: Idempotency-Key, idempotencyKey, ON CONFLICT clauses, dedupe by message id in queue consumers, requestId checks, isLoading or disabled submit guards, Flutter onPressed set to null while loading, debounce, throttle, Lock or mutex around submits
FAIL when:
  - Second identical submit creates a second record and no test checks this
  - Mutant removing the submit guard survives
PASS/ACCEPT when:
  - Repeat-call test asserts one effect
  - Guard mutants killed
  - Unique constraint with a tested conflict path
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the submit or enqueue module and record surviving guard mutants.
Exceptions:
  - Operations that are naturally repeatable with no side effect
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-006`

## TQA-MUT-007 Tests detect payment amount and subscription entitlement regressions
high | conditional | fix risk low | autofix none | requires: automatedTests
Intent: Off-by-one expiry checks, rounding errors and wrong currency units change what customers pay or access, and tests that check only that a value exists miss them.
Checks:
  - List amount, currency, rounding, discount, tax, trial and expiry computations.
  - Check that tests assert exact values at boundaries.
Mode: runtime. Look in: Stripe PaymentIntent amount and currency, invoice.paid handlers, StoreKit Transaction.currentEntitlements and expirationDate, Google Play Billing Purchase, RevenueCat CustomerInfo entitlements, Flutter in_app_purchase, trialEnd, proration, minor-unit conversions
FAIL when:
  - Mutant changing a strict expiry comparison to a non-strict one survives
  - Test asserts the amount is a number but not its minor-unit value
PASS/ACCEPT when:
  - Boundary values asserted exactly
  - Comparison and rounding mutants killed
  - Entitlement mapping tested from provider event fixtures
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the pricing or entitlement module and report survivors on comparison and rounding lines.
Exceptions:
  - Pricing fully delegated to a provider with tests of the event-to-entitlement mapping
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-007`

## TQA-MUT-008 Tests detect swallowed or altered error handling
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: An error handler that quietly returns a default makes failures look like success, and no test notices when the handler's visible result disappears.
Checks:
  - List error handlers in the unit under test.
  - Check that a test forces each error and asserts the handler's visible result.
Mode: runtime. Look in: catch blocks: catch (e) {}, except Exception: pass, rescue => e, Flutter onError returning a default, .catch(() =>, Swift do/try/catch with empty catch, Kotlin runCatching, Go if err != nil { return nil }, Retrofit onFailure without UI state
FAIL when:
  - Mutant that removes the error state transition survives
  - Error mapped to a success state with no test
PASS/ACCEPT when:
  - Forced-error tests assert visible results
  - Handler mutants killed
  - Shared error boundary with its own tests
  - Documented best-effort cleanup
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the module and record surviving mutants inside error handlers.
Exceptions:
  - Errors handled by a shared handler that has its own tests
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-008`

## TQA-MUT-009 Tests detect broken UI interaction wiring
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A tap test that checks only that a button exists keeps passing after its callback is unwired, so the action silently stops working.
Checks:
  - List user actions on each screen (submit, delete, navigate, toggle).
  - Check that each interaction test asserts the effect.
Mode: runtime. Look in: Flutter: tester.tap, find.byKey, onPressed and onTap in widget tests, expect(...) after tap; React Testing Library fireEvent and userEvent.click; Playwright getByRole(...).click(); Cypress cy.get().click(); XCUITest app.buttons[...].tap(); Espresso perform(click()); Compose performClick()
FAIL when:
  - Tap test asserts only that the button exists
  - Mutant removing the callback survives
PASS/ACCEPT when:
  - Each action asserts its effect
  - Handler-removal mutants killed
  - End-to-end test asserting the outcome of the action
Runtime check: Run `qualityguard tests mutate <path> --cmd "<test command>" --allow-execute` on the screen or component module and record surviving handler mutants.
Exceptions:
  - Actions covered by an end-to-end test that asserts the outcome
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MUT-009`
