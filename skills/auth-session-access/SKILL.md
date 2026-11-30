---
name: auth-session-access
description: Audits authentication, sessions, OAuth and authorization controls. Use when a project has login, tokens, sessions, roles or protected resources.
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: ATZ-ENT-001 ATZ-ENT-002 ATZ-FUN-001 ATZ-FUN-002 ATZ-FUN-003 ATZ-OBJ-001 ATZ-OBJ-002 ATZ-OBJ-003 ATZ-OBJ-004 ATZ-PRP-001 ATZ-PRP-002 ATZ-PRP-003 AUT-BIO-001 AUT-MFA-001 AUT-MFA-002 AUT-MFA-003 AUT-MGT-001 AUT-MGT-002 AUT-MLK-001 AUT-PWD-001 AUT-PWD-002 AUT-PWD-003 AUT-PWD-004 AUT-PWD-005 AUT-OAU-001 AUT-OAU-002 AUT-OAU-003 AUT-OAU-004 AUT-OAU-005 AUT-OAU-006 SES-LIF-001 SES-LIF-002 SES-LIF-003 SES-LIF-004 SES-LIF-005 SES-LIF-006 SES-LIF-007 SES-LIF-008 SES-LIF-009 SES-LIF-010 SES-LIF-011 UPD-SES-001 INT-SGN-001
---

# auth session access

## Purpose
Audits authentication, sessions, OAuth and authorization controls.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `auth-authorization-controls` (12 rules): authorization: object-level (BOLA/IDOR), function-level, property-level, tenant isolation, entitlements and mass assignment. Rules: `references/rules-auth-authorization-controls.md`
- `auth-credential-handling` (12 rules): credential handling: password hashing and policy, reset, enumeration, brute-force controls, MFA, OTP, magic links, local app lock and account change reauthentication. Rules: `references/rules-auth-credential-handling.md`
- `auth-oauth-federation` (6 rules): OAuth and social login: PKCE, state and nonce, redirect URI matching, server-side ID token verification, account linking and scopes. Rules: `references/rules-auth-oauth-federation.md`
- `auth-session-lifecycle` (13 rules): session and token lifecycle: cookie flags, rotation, logout invalidation, token lifetimes, refresh rotation, JWT validation, token transport, timeouts and revocation. Rules: `references/rules-auth-session-lifecycle.md`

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
- references/rules-auth-authorization-controls.md (12 rules): authorization: object-level (BOLA/IDOR), function-level, property-level, tenant isolation, entitlements and mass assignment
- references/rules-auth-credential-handling.md (12 rules): credential handling: password hashing and policy, reset, enumeration, brute-force controls, MFA, OTP, magic links, local app lock and account change reauthentication
- references/rules-auth-oauth-federation.md (6 rules): OAuth and social login: PKCE, state and nonce, redirect URI matching, server-side ID token verification, account linking and scopes
- references/rules-auth-session-lifecycle.md (13 rules): session and token lifecycle: cookie flags, rotation, logout invalidation, token lifetimes, refresh rotation, JWT validation, token transport, timeouts and revocation
<!-- qualityguard:references:end -->
