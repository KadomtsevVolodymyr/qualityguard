---
name: store-apple
description: "Audits Apple App Store submission readiness for the application code and configuration: privacy manifests, permissions, IAP, SDK requirements, account deletion and review readiness. Account and metadata items need human evidence. Never guarantees approval."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: APL-PRV-003 APL-PRV-004 APL-PRV-005 APL-PRV-006 APL-PRV-007 APL-PRV-008 APL-PRV-012 APL-PRV-014 APL-PRV-015 APL-PRV-016 APL-PRV-024 APL-PRV-025 APL-PRV-026 APL-TEC-001 APL-TEC-002 APL-TEC-003 APL-TEC-004 APL-TEC-005 APL-TEC-006 APL-TEC-007 APL-TEC-008 APL-TEC-009 APL-TEC-010 APL-TEC-011 APL-TEC-012 APL-TEC-013 APL-TEC-014 APL-TEC-015 APL-TEC-016 APL-TEC-017 APL-TEC-018 APL-TEC-019 APL-TEC-021 APL-BLD-001 APL-BLD-002 APL-BLD-003 APL-BLD-004 APL-BLD-005 APL-BLD-006 APL-BLD-007 APL-BLD-008 APL-IAP-001 APL-IAP-002 APL-IAP-003 APL-IAP-004 APL-IAP-005 APL-IAP-006 APL-IAP-007 APL-IAP-008 APL-IAP-009 APL-IAP-010 APL-IAP-011 APL-IAP-012 APL-IAP-013 APL-IAP-014 APL-IAP-015 APL-PRV-001 APL-PRV-002 APL-PRV-009 APL-PRV-010 APL-PRV-011 APL-PRV-013 APL-PRV-017 APL-PRV-018 APL-PRV-019 APL-PRV-020 APL-PRV-021 APL-PRV-022 APL-PRV-023 APL-PRV-027 APL-KID-001 APL-MET-001 APL-MET-002 APL-MET-003 APL-MET-004 APL-MET-005 APL-MET-006 APL-MET-007 APL-MET-008 APL-MET-009 APL-MET-010 APL-MET-011 APL-MET-012 APL-MET-013 APL-TEC-020
---

# store apple

## Purpose
Audits Apple App Store submission readiness for the application code and configuration: privacy manifests, permissions, IAP, SDK requirements, account deletion and review readiness. Account and metadata items need human evidence. Never guarantees approval..

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `apple-privacy-manifests` (13 rules): an iOS app against Apple privacy requirements for data collection, permission prompts, tracking and required-reason API declarations. Rules: `references/rules-apple-privacy-manifests.md`
- `apple-app-technical-guidelines` (20 rules): technical App Review Guideline conditions such as public API use, background modes, IPv6, ads placement, push notifications, login alternatives and user-generated content controls. Rules: `references/rules-apple-app-technical-guidelines.md`
- `apple-sdk-upload-requirements` (8 rules): Apple upload and platform requirements such as minimum Xcode and SDK version, deployment target, DSA trader status and receipt validation. Rules: `references/rules-apple-sdk-upload-requirements.md`
- `apple-iap-subscriptions` (15 rules): Apple In-App Purchase and subscription rules, including restore, trial disclosure, paywall content, external purchase links and promoted purchases. Rules: `references/rules-apple-iap-subscriptions.md`
- `apple-account-data-policy` (15 rules): Apple App Store account, privacy policy, health, location and kids data rules such as in-app account deletion and policy links. Rules: `references/rules-apple-account-data-policy.md`
- `apple-app-review-readiness` (14 rules): Checks Apple App Review readiness that depends on store metadata and submission artifacts, such as screenshots, age rating, review notes and demo accounts. Rules: `references/rules-apple-app-review-readiness.md`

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
- references/rules-apple-privacy-manifests.md (13 rules): an iOS app against Apple privacy requirements for data collection, permission prompts, tracking and required-reason API declarations
- references/rules-apple-app-technical-guidelines.md (20 rules): technical App Review Guideline conditions such as public API use, background modes, IPv6, ads placement, push notifications, login alternatives and user-generated content controls
- references/rules-apple-sdk-upload-requirements.md (8 rules): Apple upload and platform requirements such as minimum Xcode and SDK version, deployment target, DSA trader status and receipt validation
- references/rules-apple-iap-subscriptions.md (15 rules): Apple In-App Purchase and subscription rules, including restore, trial disclosure, paywall content, external purchase links and promoted purchases
- references/rules-apple-account-data-policy.md (15 rules): Apple App Store account, privacy policy, health, location and kids data rules such as in-app account deletion and policy links
- references/rules-apple-app-review-readiness.md (14 rules): Checks Apple App Review readiness that depends on store metadata and submission artifacts, such as screenshots, age rating, review notes and demo accounts
<!-- qualityguard:references:end -->
