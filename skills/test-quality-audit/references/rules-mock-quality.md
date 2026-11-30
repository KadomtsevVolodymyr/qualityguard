# mock-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-MCK-001 Tests do not mock most of the unit's collaborators
medium | recommendation | fix risk moderate | autofix none | requires: automatedTests
Intent: When most collaborators are replaced, the test exercises the mocks' wiring instead of the unit, and any refactor breaks it.
Checks:
  - Count mocked collaborators per test or fixture.
  - Check whether the unit has real logic left under test.
Mode: ai-assisted. Look in: jest.mock or vi.mock of several internal modules in one file, mocktail or Mockito @Mock fields, unittest.mock patch decorators stacked, GoMock NewMock calls for internal types, Swift protocol mocks for value types, RSpec instance_double for internal classes
FAIL when:
  - Order calculation test mocks the pricing, tax, discount and validator modules, leaving only wiring
  - Test mocks value objects that have no I/O
PASS/ACCEPT when:
  - External boundaries mocked, internal logic real
  - Mocks of external service boundaries only
Exceptions:
  - Unit with genuinely external collaborators only
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MCK-001`

## TQA-MCK-002 Mock responses match the real API contract
high | conditional | fix risk moderate | autofix none | requires: automatedTests
Intent: Mocks that return a shape the real API does not return let client code pass tests and fail against the real service.
Checks:
  - Compare mock response shapes with the API schema, types or OpenAPI definition.
  - Check for fields and status codes the real service never returns.
Mode: ai-assisted. Look in: msw or nock handlers, jest mockResolvedValue with object literals, Flutter Dio mocks returning Response with data maps, Mockito when(api.get) returning hand-written JSON, Retrofit test doubles, responses from requests-mock or responses library, XCTest stubbed URLProtocol JSON, Go httptest handlers, RSpec stubbed request bodies
FAIL when:
  - Mock returns a field named userName while the API schema uses user_name
  - Mock returns 200 for a route that only returns 201 or 204
PASS/ACCEPT when:
  - Mock conforms to schema or generated types
  - Mock generated from the schema
  - Partial mock labelled as partial and never used to assert the full shape
Exceptions:
  - Mocks deliberately returning partial data for a specific test, labelled as partial
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MCK-002`

## TQA-MCK-003 Mock return values are reachable by the real implementation
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A mock that returns an impossible value, such as a negative count or an empty id the code never produces, tests a state that cannot happen.
Checks:
  - Find mock return values.
  - Check whether the real collaborator can return that value.
Mode: ai-assisted. Look in: mockReturnValue, mockResolvedValue, when(...).thenReturn, Mockito thenReturn, mocktail when with literal values, return_value in unittest.mock, gomock Return(, XCTest stubs returning nil or empty
FAIL when:
  - Mock returns a negative balance that the real ledger never produces and the test asserts a success path
PASS/ACCEPT when:
  - Mock values reachable by the real collaborator
  - Injected error value to test error handling
Exceptions:
  - Error values deliberately injected to test error handling
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MCK-003`

## TQA-MCK-004 Mock state is reset between tests
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Call history and stubbed return values that survive into the next test make results depend on test order.
Checks:
  - Find mocks defined at module or suite scope.
  - Check for reset or clear calls and restore in teardown.
Mode: ai-assisted. Look in: jest.fn at module scope without mockReset, vi.mock with shared spies and no vi.restoreAllMocks, unittest.mock patch started without stop, pytest monkeypatch misuse, Mockito Mockito.reset missing for static mocks, mocktail mocks in setUpAll, XCTest mock objects stored as class properties
FAIL when:
  - Module-level spy accumulates calls and a later test asserts a call count it never made
  - Patch started in setUp and never stopped
PASS/ACCEPT when:
  - Reset or restore per test or in config
  - Runner config with automatic mock reset
Exceptions:
  - Mocks created inside each test
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MCK-004`

## TQA-MCK-005 Recorded or stubbed third-party responses are refreshed
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Recorded cassettes and fixtures from an old SDK version keep tests green after the provider has changed its response.
Checks:
  - Find recorded fixtures and cassettes for third-party APIs.
  - Compare their recording date and SDK version with the current dependency.
Mode: ai-assisted. Look in: VCR cassettes (cassettes/*.yml), Polly recordings, MSW fixtures under __fixtures__ or mocks/, Stripe test fixtures for webhook payloads, Firebase emulator fixtures, recorded JSON under test/fixtures or testdata, Flutter fixtures for SDK responses
FAIL when:
  - Webhook fixture uses an event shape the current SDK version no longer emits
  - Cassettes recorded under an older SDK major version with no refresh step
PASS/ACCEPT when:
  - Fixtures match the pinned version or are verified in CI
  - Versioned API pinned in config with a verification job
Exceptions:
  - Fixtures for stable, versioned provider APIs pinned to a documented version
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MCK-005`

## TQA-MCK-006 Global module mocks do not hide the real module's behavior
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A module-wide mock replaces every export in every test that imports it, so the real module never runs in that suite and its bugs stay hidden.
Checks:
  - Find module-wide or global mocks of shared modules.
  - Check whether any test in the suite exercises the real module.
Mode: ai-assisted. Look in: jest.mock('module') without factory in setup files, setupFiles or setupTests mocks, vi.mock at top of shared setup, Flutter test setup overriding platform channels globally, unittest.mock patch in conftest.py, Mockito mockStatic in base test classes, XCTest global stubs in shared test helpers
FAIL when:
  - Shared setup mocks the whole date or money utility module and no test runs the real one
PASS/ACCEPT when:
  - Narrow mocks, and real module covered by at least one test
  - Native platform channel stubs with no logic
Exceptions:
  - Mocks of modules with no real behavior, such as native platform stubs
Full procedure and acceptance criteria: `qualityguard rules explain TQA-MCK-006`
