---
name: backend-api
description: "Audits backend and API quality: validation, error handling, resilience, jobs, REST, GraphQL, gRPC, WebSocket and webhook endpoints and API versioning. Use for services exposing APIs."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: BE-ERR-001 BE-ERR-002 BE-ERR-003 API-ERR-001 API-ERR-003 OBS-SHD-002 OBS-LOG-002 BE-VAL-001 BE-VAL-002 BE-VAL-003 BE-VAL-004 API-VAL-001 API-VAL-002 API-VAL-003 TST-NEG-001 BE-JOB-001 BE-JOB-002 BE-JOB-003 BE-MSG-001 DB-TXN-002 API-WHK-002 CST-TRG-001 BE-TMO-001 BE-TMO-002 BE-RTY-001 BE-RTY-002 BE-RTY-003 BE-CNC-001 BE-CNC-002 BE-RATE-002 BE-CFG-001 BE-TIME-001 BE-CACHE-001 BE-CACHE-002 BE-STRM-001 TPS-RES-003 CST-AIU-001 API-VER-001 API-VER-002 API-VER-003 API-IDM-001 API-IDM-002 API-IDM-003 API-CTR-001 API-CTR-002 API-CTR-003 API-GRP-003 REL-API-001 API-PAG-001 API-PAG-002 API-PAG-003 API-PAG-004 API-PAG-005 API-ERR-002 API-ERR-004 API-ERR-005 API-CAC-001 API-GQL-001 API-GQL-002 API-GQL-003 API-GQL-004 API-GRP-001 API-GRP-002 API-GRP-004 API-WSK-001 API-WSK-002 API-WSK-003 API-WSK-004 API-WHK-001 API-WHK-003 API-WHK-004 API-WHK-005
---

# backend api

## Purpose
Audits backend and API quality: validation, error handling, resilience, jobs, REST, GraphQL, gRPC, WebSocket and webhook endpoints and API versioning.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `backend-error-handling` (7 rules): error handling, leaked internals, swallowed exceptions and global handlers in backend code. Rules: `references/rules-backend-error-handling.md`
- `backend-input-validation` (8 rules): server-side validation, body limits, upload handling and field allowlisting in backend handlers. Rules: `references/rules-backend-input-validation.md`
- `backend-jobs-and-messaging` (7 rules): background jobs, queues, event consumers and idempotent processing. Rules: `references/rules-backend-jobs-and-messaging.md`
- `backend-resilience` (15 rules): timeouts, retries, circuit breaking, rate limiting, concurrency and caching in backend services. Rules: `references/rules-backend-resilience.md`
- `api-versioning-and-contracts` (11 rules): API versioning, breaking-change gating, deprecation, idempotency and contract drift. Rules: `references/rules-api-versioning-and-contracts.md`
- `rest-api-quality` (14 rules): REST API validation, error semantics, status codes, pagination and caching. Rules: `references/rules-rest-api-quality.md`
- `graphql-and-grpc-quality` (8 rules): GraphQL query limits, resolver batching, gRPC deadlines, status codes and protobuf evolution. Rules: `references/rules-graphql-and-grpc-quality.md`
- `websocket-and-webhook-quality` (9 rules): WebSocket handshake security, heartbeats, backpressure and inbound and outbound webhook handling. Rules: `references/rules-websocket-and-webhook-quality.md`

## Audit workflow
1. Open `references/audit-protocol.md` once, then only the topic rule files that apply (the plan from `qualityguard plan` names them).
2. For each rule follow its discover list and procedure; check valid equivalents and shared wrappers before reporting a missing behavior.
3. Record PASS, FAIL, ACCEPTED, NOT_APPLICABLE, UNVERIFIED, NEEDS_RUNTIME_TEST or NEEDS_MANUAL_REVIEW per rule.

## Evidence requirements
Every FAIL cites file, 1-based line and a verbatim quote. Runtime-only behavior is NEEDS_RUNTIME_TEST with the reproduction steps from the rule. Never invent evidence.

## False positives
Behavior provided by shared components, framework defaults, platform controls or an intentional product decision. Apply the quality sufficiency policy: report only meaningful, proportionate deficiencies.

## Remediation constraints
Smallest change that satisfies the acceptance criteria. Preserve business logic, navigation, design system, API contracts, schemas, authentication and payment behavior. No new dependencies. Never edit tests, goldens or snapshots to make checks pass.

## Acceptance criteria
The acceptance criteria of each touched rule hold, behavior outside the finding is unchanged, and the finding re-checks as resolved.

## Output format
JSON findings per `references/finding-format.md`.

<!-- qualityguard:references:begin -->
## References
Open only what the audit plan names.
- references/audit-protocol.md: how to audit and prove findings.
- references/finding-format.md: required JSON output.
- references/rules-backend-error-handling.md (7 rules): error handling, leaked internals, swallowed exceptions and global handlers in backend code
- references/rules-backend-input-validation.md (8 rules): server-side validation, body limits, upload handling and field allowlisting in backend handlers
- references/rules-backend-jobs-and-messaging.md (7 rules): background jobs, queues, event consumers and idempotent processing
- references/rules-backend-resilience.md (15 rules): timeouts, retries, circuit breaking, rate limiting, concurrency and caching in backend services
- references/rules-api-versioning-and-contracts.md (11 rules): API versioning, breaking-change gating, deprecation, idempotency and contract drift
- references/rules-rest-api-quality.md (14 rules): REST API validation, error semantics, status codes, pagination and caching
- references/rules-graphql-and-grpc-quality.md (8 rules): GraphQL query limits, resolver batching, gRPC deadlines, status codes and protobuf evolution
- references/rules-websocket-and-webhook-quality.md (9 rules): WebSocket handshake security, heartbeats, backpressure and inbound and outbound webhook handling
<!-- qualityguard:references:end -->
