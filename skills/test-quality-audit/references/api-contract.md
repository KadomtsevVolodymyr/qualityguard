# API and contract tests

API tests call endpoints and assert status codes, response shapes and side effects. Contract tests check that a client and a provider agree on the shape. Use this reference for HTTP handler tests, consumer-driven contract tests, and mocked clients.

## Detect
- Node: Supertest `request(app)`, `supertest`, `pact`, `msw` handlers, `nock` interceptors.
- Python: `pytest` with `TestClient` or `httpx.AsyncClient`, `requests-mock`, `responses`, Pact Python.
- Go: `httptest.NewRecorder`, `httptest.NewServer`, Pact Go.
- Java and Kotlin: MockMvc, `WebTestClient`, Spring Cloud Contract, Pact JVM.
- Dart and Flutter: `MockClient` from `package:http/testing`, Dio test adapters, `mocktail` around API clients.
- Swift: `URLProtocol` subclass stubs, Pact Swift. Ruby: RSpec request specs, VCR, WebMock.

## Check
- Each endpoint test asserts the success status, the error statuses the endpoint returns, and the fields clients use (TQA-MUT-005).
- Mock responses match the schema or generated types (TQA-MCK-002).
- Recorded fixtures match the pinned provider version (TQA-MCK-005).
- Authorization denial is asserted for protected endpoints (TQA-COV-008, TQA-MUT-002).
- Input validation returns the documented error code and body (TST-NEG-001).
- Idempotent operations are repeated in tests and assert one effect (TQA-MUT-006).
- Pagination boundaries are asserted (TQA-COV-005).

## Valid equivalents
- Consumer-driven contract tests (Pact) that verify the provider against recorded consumer expectations (TST-CTR-001).
- OpenAPI validation middleware in tests that reject responses not matching the spec.
- Generated mock clients from the same schema.
- Snapshot tests of a wire format, where the snapshot is the contract (see golden-snapshot.md).

## Typical findings
- Test asserts `res.status !== 500` or `status_code < 500` only (TQA-ASR-003).
- Mock returns `userName` while the schema says `user_name` (TQA-MCK-002).
- Test checks that the response has a body, not the fields the client reads.
- Endpoint returns 201 but the test only checks for 200 or 2xx.
- Webhook fixture uses an event shape the current SDK no longer sends (TQA-MCK-005).
- Test sends the request with a hard-coded token that the auth middleware is stubbed to accept.

## Mutation hints
- Change a status code, drop a serialized field, reorder a list or change a default value in the serializer. Each surviving mutant is a finding (TQA-MUT-005).

## False positives
- Endpoints explicitly internal with no client consumer.
- Status ranges asserted intentionally because the spec defines a range.
- Mocks generated from the schema, where field names are not hand-written.
- Tests for framework routing that only check the route is registered.

## Runner notes
- Supertest: `expect(res.body).toMatchObject` checks partial shape; use `toEqual` with the full expected object where the shape is the contract.
- pytest TestClient: check `raise_server_exceptions` is not disabled to hide errors.
- MockMvc: `andExpect(jsonPath(...))` per field; a bare `status().isOk()` is not enough for a contract.
- Go httptest: assert the recorder's status and body, not only that the handler returned.

## Evidence to cite
- Test file and line, endpoint or route, the schema or handler line it should match, and the missing or looser assertion.
