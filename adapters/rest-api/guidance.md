# REST API guidance for QualityGuard

Verify status codes and header semantics against RFC 9110 and current framework docs before reporting. Framework-specific identifiers are in the framework adapters.

## Where the contract lives
- OpenAPI: `openapi.yaml`, `openapi.json`, `swagger.*`, `docs/api/`; generated specs from code decorators.
- Route definitions: framework routers (see the nodejs, python, dotnet, laravel, rails, spring-boot adapters).
- Versioning: path prefixes (`/v1/`), `Accept` headers, or `API-Version` headers.

## Request validation
- Validate path, query, header and body against a schema on every operation; undeclared fields should be rejected or ignored explicitly, not silently stored.
- Enforce maximum body size, array lengths, string lengths, and pagination limits (`limit` capped server-side).
- Reject unknown content types with 415; do not parse XML or form data on JSON-only endpoints without need.
- Mass assignment: map input DTOs to write models explicitly; never assign the request object directly to a persistence model.
- Identifiers: validate format (UUID, integer ranges) before lookup.

## Authentication and authorization
- Authentication failures return 401 with `WWW-Authenticate`; authenticated but not permitted returns 403. Returning 404 for hidden resources is a valid choice, not a finding.
- Object-level authorization on every `GET /{id}`, `PATCH`, `DELETE`: check ownership or tenant, not only that the caller is logged in (BOLA/IDOR).
- Function-level authorization: admin routes separated and checked, not only hidden in the UI.
- Tokens: bearer tokens in `Authorization` header, not in query strings (query strings are logged).
- Valid alternative: gateway-enforced auth with the service trusting only gateway-signed identity.

## HTTP semantics
- Use correct verbs: GET is safe and cacheable without side effects; PUT is idempotent; POST creates or triggers; DELETE is idempotent.
- Status codes: 201 with `Location` on create; 204 for empty success; 400 for malformed input; 409 for conflicts; 422 is optional where the framework uses it for validation errors; 429 with `Retry-After` for rate limits.
- Error bodies follow one format (RFC 9457 `application/problem+json` is a common choice). Do not include stack traces, SQL, or internal class names.

## Rate limiting and abuse
- Per-client limits on auth, password reset, and expensive endpoints; return `429` and `RateLimit-*` or `Retry-After`.
- Limit pagination and filter cost; unbounded `page size` or deep offsets are findings.
- Limit request body and upload sizes at the edge and the app.

## Idempotency and concurrency
- Non-idempotent POST that moves money or creates orders needs an `Idempotency-Key` with stored results and TTL.
- Use `ETag` / `If-Match` for optimistic concurrency on updates to shared resources.

## Pagination and filtering
- Cursor pagination for large or changing collections; offset pagination is acceptable for small, stable sets.
- Filter parameters are allowlisted; sort fields are allowlisted (see SQL injection rules in the database adapters).

## Responses and data exposure
- Return only fields the caller may read; avoid returning full internal models (excessive data exposure).
- Use `Cache-Control: no-store` on responses with personal or session data.
- CORS restricted to known origins; see framework adapters.

## Transport and headers
- HTTPS only; `Strict-Transport-Security` on public hosts.
- `X-Content-Type-Options: nosniff` on JSON responses that could be rendered.

## Webhooks (outbound and inbound)
- Inbound: verify signature over raw body, timestamp tolerance, idempotent processing by event id.
- Outbound: sign payloads (HMAC), include event ids and timestamps, retry with backoff, and do not block the request path.

## Versioning and deprecation
- Breaking changes require a new version or additive-only evolution; announce deprecations with `Deprecation` and `Sunset` headers (RFC 8594 Sunset; Deprecation header is a draft).

## Logging
- Log method, route template (not raw path with ids where sensitive), status, latency and request id. Do not log bodies containing credentials or personal data.

## Common false positives
- `GET /health` without auth, by design.
- Public read-only catalog endpoints.
- 404 instead of 403 for hidden resources.
- Generated OpenAPI specs that are the source of truth for client SDKs.

## Verify against current docs
- RFC 9457 problem details adoption in the chosen framework.
- OpenAPI version used by the repo's tooling.
