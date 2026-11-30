---
name: reliability-networking
description: "Audits networking reliability: timeouts, cancellation, retries and idempotency, token refresh concurrency, pagination and cache staleness. Use when a client or service calls remote APIs."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: NET-TMO-001 NET-TMO-002 NET-TMO-003 NET-TMO-004 NET-TMO-005 NET-TMO-006 NET-TMO-007 NET-TMO-008 NET-TMO-009 NET-TMO-010 TPS-RES-004 NET-RTY-001 NET-RTY-002 NET-RTY-003 NET-RTY-004 NET-RTY-005 NET-RTY-006 NET-RTY-007 NET-RTY-008 NET-RTY-009 NET-RTY-010 DLC-SYN-003 NET-AUT-001 NET-AUT-002 NET-AUT-003 NET-AUT-004 NET-AUT-005 NET-AUT-006 NET-AUT-007 NET-AUT-008 NET-PAG-001 NET-PAG-002 NET-PAG-003 NET-PAG-004 NET-PAG-005 NET-PAG-006 NET-PAG-007 NET-PAG-008 NET-PAG-009 NET-PAG-010 NET-PAG-011 CST-POL-001 CST-REQ-001
---

# reliability networking

## Purpose
Audits networking reliability: timeouts, cancellation, retries and idempotency, token refresh concurrency, pagination and cache staleness.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `net-timeouts-cancellation` (11 rules): network timeouts and cancellation in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-net-timeouts-cancellation.md`
- `net-retry-backoff-idempotency` (11 rules): retries, backoff and idempotency in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-net-retry-backoff-idempotency.md`
- `net-token-refresh-concurrency` (8 rules): token refresh and session concurrency in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-net-token-refresh-concurrency.md`
- `net-pagination-realtime-cache` (13 rules): pagination, realtime and cache staleness in mobile and web projects against the linked QualityGuard rules. Rules: `references/rules-net-pagination-realtime-cache.md`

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
- references/rules-net-timeouts-cancellation.md (11 rules): network timeouts and cancellation in mobile and web projects against the linked QualityGuard rules
- references/rules-net-retry-backoff-idempotency.md (11 rules): retries, backoff and idempotency in mobile and web projects against the linked QualityGuard rules
- references/rules-net-token-refresh-concurrency.md (8 rules): token refresh and session concurrency in mobile and web projects against the linked QualityGuard rules
- references/rules-net-pagination-realtime-cache.md (13 rules): pagination, realtime and cache staleness in mobile and web projects against the linked QualityGuard rules
<!-- qualityguard:references:end -->
