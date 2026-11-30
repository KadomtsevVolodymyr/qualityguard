# api-versioning-and-contracts: rule instructions

Generated from the rule registry. Do not edit by hand.

## API-VER-001 Explicit API versioning strategy
medium | conditional | fix risk moderate | autofix none | requires: httpServer | confirm: Project exposes an HTTP API to consumers outside the team that deploys it (public, partner or SDK-backed API)
Intent: Consumers need a stable way to adopt changes without breakage.
Checks:
  - Verify a versioning scheme (path, header or media type) is documented and applied consistently.
Mode: ai-assisted. Look in: Route prefixes: /v1, /v2, /api/v1, version segments in route tables, router mounts with version prefixes | Version headers and media types: Accept: application/vnd, X-API-Version, api-version query parameter, versioning options in framework config (NestJS enableVersioning, Spring version mappings)
FAIL when:
  - Public routes with no version segment, header or media type, and no documented plan to add one
  - Versioned and unversioned routes with contradictory behavior
PASS/ACCEPT when:
  - A documented versioning scheme is applied to every public route
  - Versioning applied by the gateway and documented in repo config
  - Private API consumed only by a lockstep-deployed client
Exceptions:
  - Private APIs consumed only by a lockstep-deployed client.
Full procedure and acceptance criteria: `qualityguard rules explain API-VER-001`

## API-VER-002 Breaking changes are gated
high | conditional | fix risk high | autofix none | requires: httpServer | confirm: Project exposes an HTTP API consumed by external clients or clients on a different release cycle
Intent: Removing fields, tightening validation or changing types breaks deployed clients.
Checks:
  - Compare the contract diff for removed fields, renamed paths, type changes and new required inputs.
Mode: ai-assisted. Look in: Contract history: openapi files, proto files and schema files in git history or changelogs, CHANGELOG.md entries mentioning removed, renamed or required | Breaking-change gates in CI: oasdiff, openapi-diff, buf breaking, graphql-inspector, see API-CTR-002
FAIL when:
  - Field removed from a response in the same version with no changelog or migration window
  - Optional request field made required in a released version
  - Path renamed with no alias or redirect
PASS/ACCEPT when:
  - Breaking changes appear only in new versions or with a documented migration window
  - Additive-only change
  - Breaking change released under a new version
  - CI breaking-change gate that blocks the change
Exceptions:
  - APIs with all consumers under the same release train.
Full procedure and acceptance criteria: `qualityguard rules explain API-VER-002`

## API-VER-003 Deprecation is signalled to clients
low | recommendation | fix risk low | autofix none | requires: httpServer | confirm: Project exposes an HTTP API to external consumers and has endpoints scheduled for removal
Intent: Clients should learn about upcoming removals before they happen.
Checks:
  - Check deprecated endpoints are flagged in the spec and emit Deprecation or Sunset headers.
Mode: ai-assisted. Look in: Deprecation markers: deprecated: true in OpenAPI, @Deprecated annotations, @deprecated JSDoc on handlers, deprecation decorators | Headers: Deprecation, Sunset, Link rel="deprecation", res.set('Sunset', ), Warning header
FAIL when:
  - Endpoint deprecated in code with no spec flag, header or changelog entry
  - Endpoint removed with no prior notice in the changelog
PASS/ACCEPT when:
  - Deprecated endpoints are flagged in the spec and emit Deprecation or Sunset headers with a date
  - Changelog entry with a removal date, published to consumers
  - Deprecation communicated through a documented developer channel
Exceptions:
  - Endpoints never released externally.
Full procedure and acceptance criteria: `qualityguard rules explain API-VER-003`

## API-IDM-001 Idempotency keys on create and payment operations
low | recommendation | fix risk moderate | autofix none | requires: httpServer
Intent: A retried POST after a network timeout must not duplicate orders or charges.
Checks:
  - Verify state-creating POST endpoints accept an Idempotency-Key and store the first result.
Mode: ai-assisted. Look in: Header reads: Idempotency-Key, idempotency-key, X-Idempotency-Key, Idempotency-Key header middleware | Create and payment handlers: POST routes creating orders, payments, charges, transfers, subscriptions; calls to Stripe, PayPal or Adyen create-charge APIs with idempotency options
FAIL when:
  - POST /orders or POST /payments creates a record with no key and no unique constraint
  - Charge call to a payment provider sends no idempotency key on a retried path
PASS/ACCEPT when:
  - Repeating a POST with the same key returns the stored response with no second effect
  - Natural keys are enforced by unique constraints
  - Idempotency middleware storing the first response per key
  - Payment provider call passed its own idempotency key
  - Database unique constraint on a natural business key
Exceptions:
  - Operations with a natural unique business key enforced by the database.
Full procedure and acceptance criteria: `qualityguard rules explain API-IDM-001`

## API-IDM-002 Idempotency key scope and payload binding
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Keys reused with a different payload or by another user must not return unrelated results.
Checks:
  - Check stored keys are scoped per caller and compared against a request fingerprint, with a retention window.
Mode: ai-assisted. Look in: Idempotency storage: idempotency_keys table, Redis SETNX keys with idempotency prefix, stored response columns, request_hash or fingerprint columns | Key comparison: hashing of body, comparison of stored method and path, caller scoping by user id or tenant id in the key
FAIL when:
  - Key stored without caller scope, so one user's key returns another user's response
  - Reused key with a different body returns the first response with 200
  - Keys stored with no expiry
PASS/ACCEPT when:
  - Keys are scoped per caller and fingerprinted
  - Reuse with a different body returns a conflict and keys expire after a documented period
  - Shared idempotency library that fingerprints requests
  - Server-generated keys that are never accepted from clients
Exceptions:
  - Keys generated server side only.
Full procedure and acceptance criteria: `qualityguard rules explain API-IDM-002`

## API-IDM-003 Idempotent semantics for PUT and DELETE
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Repeating PUT or DELETE should leave the same state and not fail unpredictably.
Checks:
  - Check PUT replaces fully and DELETE of a missing resource has a defined, stable outcome.
Mode: ai-assisted. Look in: PUT handlers: router.put, @Put, PUT routes, method PUT in route tables, update handlers that replace the resource | DELETE handlers: router.delete, @Delete, DELETE routes, delete methods returning 404 or 204 on repeat
FAIL when:
  - PUT that merges partial data so omitted fields keep varying values
  - DELETE that returns 204 the first time and 500 on repeat
  - Repeated DELETE triggers a side effect each time
PASS/ACCEPT when:
  - Repeated PUT with the same body leaves the same state
  - Repeated DELETE returns the same documented status with no extra side effects
  - Documented 404 on repeat DELETE that is stable
  - Soft-delete recording each attempt by design
Exceptions:
  - Soft-delete flows that deliberately record each attempt.
Full procedure and acceptance criteria: `qualityguard rules explain API-IDM-003`

## API-CTR-001 Published contract matches implementation
high | conditional | fix risk moderate | autofix none | requires: httpServer | confirm: Project publishes an API contract (OpenAPI, AsyncAPI, protobuf or GraphQL schema) that external or separate clients rely on
Intent: Drift between OpenAPI or proto files and real behavior misleads clients and generated SDKs.
Checks:
  - Compare declared routes, required fields and response codes to handler behavior.
Mode: ai-assisted. Look in: Contract files: openapi.yaml, openapi.json, swagger.*, *.proto, schema.graphql, asyncapi.yaml, docs/api/** | Generation hooks: swagger-jsdoc, @nestjs/swagger, FastAPI auto docs, springdoc, Swashbuckle, oapi-codegen, buf generate
FAIL when:
  - Declared route missing from the implementation or implemented route missing from the spec
  - Spec marks a field required that the handler never returns, or the reverse
  - Spec lists 200 only while the handler returns 201 or 204 for the same operation
PASS/ACCEPT when:
  - Each declared route, method, required field and status code matches the handler
  - CI or build step regenerates or validates the contract
  - Spec generated from code annotations or decorators during build
  - Contract tests that validate responses against the spec in CI
  - Contract explicitly marked draft or experimental
Exceptions:
  - Contracts explicitly marked as draft.
Full procedure and acceptance criteria: `qualityguard rules explain API-CTR-001`

## API-CTR-002 Consumer-facing contract tests exist
medium | recommendation | fix risk moderate | autofix none | requires: httpServer | confirm: Project publishes an API contract that external or separate clients rely on
Intent: Automated contract checks catch breaking changes before release.
Checks:
  - Check CI runs schema diff or consumer-driven contract tests against the previous released contract.
Mode: ai-assisted. Look in: CI workflows: .github/workflows, .gitlab-ci.yml, Jenkinsfile, bitrise.yml, azure-pipelines.yml steps mentioning oasdiff, openapi-diff, buf breaking, graphql-inspector, pact, schemathesis, dredd | Contract test directories: pact/, contracts/, tests with Pact or consumer contract fixtures
FAIL when:
  - Contract is published but no CI job compares it with a previous version
  - Schema diff step present but set to warning-only for breaking changes
PASS/ACCEPT when:
  - A CI job fails when a breaking change is detected against the released contract
  - buf breaking or oasdiff step with failing exit on breaking changes
  - Consumer-driven contract tests (Pact) verified in CI
  - Another system gates contract diffs and that gate is documented
Exceptions:
  - Single-repo APIs with a generated client verified by type checks.
Full procedure and acceptance criteria: `qualityguard rules explain API-CTR-002`

## API-CTR-003 Backward-compatible enum and field evolution
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: API is consumed by clients that may run an older version than the server, such as mobile apps, public SDKs or partner integrations
Intent: Adding an enum value or optional field must not crash older clients, and servers must tolerate unknown input from newer ones.
Checks:
  - Check clients and servers handle unknown enum values and extra fields gracefully.
Mode: ai-assisted. Look in: Enum decoding: Codable enums with no default case, Kotlin enum valueOf, Dart enum switch without default, TypeScript union switch without default, Java Enum.valueOf, Go string-to-enum conversions, pydantic Literal types | Strict decoding flags: additionalProperties false, extra='forbid', FAIL_ON_UNKNOWN_PROPERTIES, DisallowUnknownFields, Json strict mode, unknownFields rejection
FAIL when:
  - Client enum decode throws on an unknown string value with no fallback
  - Server request DTO rejects any unknown property, so a newer client breaks
  - Switch over an API enum with no default and an exhaustive assertion that crashes on new values
PASS/ACCEPT when:
  - Unknown enum values map to a safe default or Unknown case
  - Extra response fields are ignored by clients
  - Unknown member or default case in enum decoding
  - Server ignores extra fields on read and rejects only unknown fields on write where documented
  - Internal enums that never leave the service
Exceptions:
  - Internal enums never leaving the service.
Full procedure and acceptance criteria: `qualityguard rules explain API-CTR-003`

## API-GRP-003 Protobuf field numbers never reused
high | conditional | fix risk high | autofix none | requires: grpc
Intent: Reusing or renumbering a field corrupts data for existing readers.
Checks:
  - Diff proto files for changed field numbers or types and check removed fields are reserved.
Mode: ai-assisted. Look in: Proto files: *.proto, buf.yaml, buf.lock, .proto files under proto/ or api/, reserved statements, field numbers (= N;) | Breaking-change tooling: buf breaking, protolock, CI steps comparing proto against the released version
FAIL when:
  - Field number changed or reused for a different field
  - Field type changed from int32 to string in a released message
  - Removed field with no reserved entry
PASS/ACCEPT when:
  - Removed fields are reserved by number and name
  - Field numbers and types are unchanged across releases, verified by a breaking-change check
  - buf breaking check in CI with failing exit on breaking changes
  - Proto file that has never been deployed
Exceptions:
  - Proto files that have never been deployed.
Full procedure and acceptance criteria: `qualityguard rules explain API-GRP-003`

## REL-API-001 Minimum supported client version enforced
medium | conditional | fix risk moderate | autofix none | requires: httpServer | confirm: Backend serves native mobile app clients that cannot be force-updated
Intent: Old mobile clients stay in the wild forever and break against evolved APIs.
Checks:
  - Check the backend can detect client version and demand an upgrade or support old contracts.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,swift,dart} | client version inputs: X-App-Version, App-Version, client_version, app_version headers or body fields | minimum version config: minVersion, minimumVersion, minClientVersion, min_supported_version | upgrade responses: HTTP 426, upgrade_required, UPGRADE_REQUIRED, force update fields
FAIL when:
  - Old clients receive generic 500 or schema errors because no version check exists
  - No client version header or minimum version config is defined
PASS/ACCEPT when:
  - Backend compares the client version with a configured minimum and returns a clear upgrade-required response
  - Documented backward compatibility window with dates
  - Web-only products (per exceptions)
Exceptions:
  - Web-only products.
Full procedure and acceptance criteria: `qualityguard rules explain REL-API-001`
