---
name: security-core
description: "Audits application and API security: secrets, injection, TLS, browser defenses, API hardening, webhook integrity, backend-as-a-service access rules, supply chain and tenant isolation. Use when reviewing code, configuration or dependencies for exploitable weaknesses."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: SEC-SCR-001 SEC-SCR-002 SEC-SCR-003 SEC-SCR-004 SEC-SCR-005 SEC-SCR-006 SEC-SCR-007 SEC-SCR-008 SEC-SCR-009 SEC-SCR-010 SEC-INJ-001 SEC-INJ-002 SEC-INJ-003 SEC-INJ-004 SEC-INJ-005 SEC-INJ-006 SEC-INJ-007 SEC-INJ-008 SEC-INJ-009 SEC-INJ-010 SEC-TLS-001 SEC-TLS-002 SEC-TLS-003 SEC-TLS-004 SEC-TLS-005 SEC-TLS-006 SEC-TLS-007 SEC-WEB-001 SEC-WEB-002 SEC-WEB-003 SEC-WEB-004 SEC-WEB-005 SEC-WEB-006 SEC-WEB-007 SEC-WEB-008 SEC-WEB-009 SEC-WEB-010 SEC-WEB-011 SEC-WEB-012 SEC-API-001 SEC-API-002 SEC-API-003 SEC-API-004 SEC-API-005 SEC-API-006 SEC-API-007 SEC-API-008 SEC-SSR-001 SEC-SSR-002 SEC-SSR-003 SEC-SSR-004 SEC-SSR-005 SEC-WHK-001 SEC-WHK-002 SEC-WHK-003 SEC-WHK-004 SEC-WHK-005 SEC-WHK-006 SEC-BAS-001 SEC-BAS-002 SEC-BAS-003 SEC-BAS-004 SEC-BAS-005 SEC-BAS-006 SEC-BAS-007 SEC-BAS-008 SEC-BAS-009 SUP-DEP-001 SUP-DEP-002 SUP-DEP-003 SUP-DEP-004 SUP-DEP-005 SUP-DEP-006 SUP-DEP-007 SUP-DEP-008 SUP-DEP-009 SUP-DEP-010 DB-TEN-001 DB-TEN-002 DB-TEN-003 DB-TEN-004 DB-RED-001 DB-RED-002 DB-RED-003 DB-RED-004 DB-FST-001 DB-FST-002
---

# security core

## Purpose
Audits application and API security: secrets, injection, TLS, browser defenses, API hardening, webhook integrity, backend-as-a-service access rules, supply chain and tenant isolation.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `security-secrets-exposure` (10 rules): whether credentials, API keys, signing keys and tokens are exposed in source, git history, mobile binaries, web bundles or CI config. Rules: `references/rules-security-secrets-exposure.md`
- `security-injection-defense` (10 rules): injection classes: SQL, NoSQL, command, path traversal, template, deserialization, XXE, log injection, ReDoS and query-language injection. Rules: `references/rules-security-injection-defense.md`
- `security-transport-tls` (7 rules): transport security: HTTPS everywhere, cleartext settings, certificate validation, pinning, TLS versions and HSTS. Rules: `references/rules-security-transport-tls.md`
- `security-web-browser-defenses` (12 rules): browser-facing defenses: XSS output encoding, sanitization, CSP, CSRF, CORS, clickjacking, security headers, redirects, postMessage, SRI and uploads. Rules: `references/rules-security-web-browser-defenses.md`
- `security-api-hardening` (13 rules): API hardening and outbound request safety: rate limiting, payload and page bounds, GraphQL limits, error leakage, inventory, upstream trust, idempotency and SSRF controls. Rules: `references/rules-security-api-hardening.md`
- `security-webhooks-integrity` (6 rules): incoming and outgoing webhook security: signature verification, replay protection, raw body handling, secret management and safe failure. Rules: `references/rules-security-webhooks-integrity.md`
- `security-baas-access-rules` (9 rules): backend-as-a-service access control: Firebase Firestore, Realtime Database and Storage rules, Supabase RLS and service keys, serverless function auth and public buckets. Rules: `references/rules-security-baas-access-rules.md`
- `supply-chain-dependencies` (10 rules): dependency and build supply chain: lockfiles, vulnerability scanning, pinning, typosquatting, install scripts, abandoned packages, CI action pinning, provenance, SBOM and registry tokens. Rules: `references/rules-supply-chain-dependencies.md`
- `tenant-isolation-and-cache-stores` (10 rules): tenant scoping, row-level security, Firestore rules and Redis or Firestore usage hygiene. Rules: `references/rules-tenant-isolation-and-cache-stores.md`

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
- references/rules-security-secrets-exposure.md (10 rules): whether credentials, API keys, signing keys and tokens are exposed in source, git history, mobile binaries, web bundles or CI config
- references/rules-security-injection-defense.md (10 rules): injection classes: SQL, NoSQL, command, path traversal, template, deserialization, XXE, log injection, ReDoS and query-language injection
- references/rules-security-transport-tls.md (7 rules): transport security: HTTPS everywhere, cleartext settings, certificate validation, pinning, TLS versions and HSTS
- references/rules-security-web-browser-defenses.md (12 rules): browser-facing defenses: XSS output encoding, sanitization, CSP, CSRF, CORS, clickjacking, security headers, redirects, postMessage, SRI and uploads
- references/rules-security-api-hardening.md (13 rules): API hardening and outbound request safety: rate limiting, payload and page bounds, GraphQL limits, error leakage, inventory, upstream trust, idempotency and SSRF controls
- references/rules-security-webhooks-integrity.md (6 rules): incoming and outgoing webhook security: signature verification, replay protection, raw body handling, secret management and safe failure
- references/rules-security-baas-access-rules.md (9 rules): backend-as-a-service access control: Firebase Firestore, Realtime Database and Storage rules, Supabase RLS and service keys, serverless function auth and public buckets
- references/rules-supply-chain-dependencies.md (10 rules): dependency and build supply chain: lockfiles, vulnerability scanning, pinning, typosquatting, install scripts, abandoned packages, CI action pinning, provenance, SBOM and registry tokens
- references/rules-tenant-isolation-and-cache-stores.md (10 rules): tenant scoping, row-level security, Firestore rules and Redis or Firestore usage hygiene
<!-- qualityguard:references:end -->
