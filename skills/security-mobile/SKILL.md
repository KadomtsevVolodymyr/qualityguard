---
name: security-mobile
description: "Audits mobile app security: exported components, deep link and WebView surfaces, secure storage, backups and release hardening on Android and iOS. Use when reviewing Flutter, React Native or native mobile projects for device-side weaknesses."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: SEC-MOB-001 SEC-MOB-002 SEC-MOB-003 SEC-MOB-004 SEC-MOB-005 SEC-MOB-006 SEC-MOB-007 SEC-MOB-008 SEC-MOB-009 SEC-MOB-010 SEC-MOB-011 SEC-MOB-012 SEC-MOB-013 SEC-STO-001 SEC-STO-002 SEC-STO-003 SEC-STO-004 SEC-STO-005 SEC-STO-006 SEC-STO-007
---

# security mobile

## Purpose
Audits mobile app security: exported components, deep link and WebView surfaces, secure storage, backups and release hardening on Android and iOS.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `security-mobile-platform-surfaces` (13 rules): mobile attack surface: deep links, WebViews, JavaScript bridges, exported Android components, PendingIntents, debug flags, screenshots, attestation, obfuscation and logging. Rules: `references/rules-security-mobile-platform-surfaces.md`
- `security-mobile-secure-storage` (7 rules): on-device and browser storage of tokens and sensitive data: Keychain and Keystore use, local database encryption, backups, shared storage and web storage. Rules: `references/rules-security-mobile-secure-storage.md`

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
- references/rules-security-mobile-platform-surfaces.md (13 rules): mobile attack surface: deep links, WebViews, JavaScript bridges, exported Android components, PendingIntents, debug flags, screenshots, attestation, obfuscation and logging
- references/rules-security-mobile-secure-storage.md (7 rules): on-device and browser storage of tokens and sensitive data: Keychain and Keystore use, local database encryption, backups, shared storage and web storage
<!-- qualityguard:references:end -->
