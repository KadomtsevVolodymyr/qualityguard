---
name: store-google
description: "Audits Google Play submission readiness for the application code and configuration: target API, data safety, permissions, billing, families, ads and account deletion. Console declarations need human evidence. Never guarantees approval."
compatibility: Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.
metadata:
  version: 0.2.0
  rules: GPL-TGT-001 GPL-TGT-002 GPL-TGT-003 GPL-TGT-004 GPL-TGT-005 GPL-TGT-006 GPL-TGT-007 GPL-TGT-008 GPL-DSF-001 GPL-DSF-002 GPL-DSF-003 GPL-DSF-004 GPL-DSF-005 GPL-DSF-006 GPL-DSF-007 GPL-DSF-008 GPL-DSF-009 GPL-DSF-010 GPL-PRM-001 GPL-PRM-002 GPL-PRM-003 GPL-PRM-004 GPL-PRM-005 GPL-PRM-006 GPL-PRM-007 GPL-PRM-008 GPL-PRM-009 GPL-PRM-010 GPL-DEC-001 GPL-DEC-002 GPL-DEC-003 GPL-DEC-004 GPL-DEC-005 GPL-DEC-006 GPL-DEC-007 GPL-DEC-008 GPL-PAY-001 GPL-PAY-002 GPL-PAY-003 GPL-PAY-004 GPL-PAY-005 GPL-PAY-006 GPL-PAY-007 GPL-ADS-001 GPL-ADS-002 GPL-ADS-003 GPL-ADS-004 GPL-ADS-005 GPL-ADS-006 GPL-FAM-001 GPL-FAM-002 GPL-FAM-003 GPL-FAM-004 GPL-FAM-005 GPL-FAM-006 GPL-FAM-007 GPL-FAM-008 GPL-PRV-001 GPL-PRV-002 GPL-PRV-003 GPL-PRV-004 GPL-PRV-005 GPL-PRV-006 GPL-PRV-007 GPL-PRV-008 GPL-PRV-009 GPL-PRV-010 GPL-PRV-011 GPL-PRV-012 GPL-PRV-013 GPL-ACD-001 GPL-ACD-002 GPL-ACD-003 GPL-ACD-004 GPL-ACD-005
---

# store google

## Purpose
Audits Google Play submission readiness for the application code and configuration: target API, data safety, permissions, billing, families, ads and account deletion. Console declarations need human evidence. Never guarantees approval..

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has `requires` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
- `google-play-target-api` (8 rules): Google Play target API level requirements and availability rules for Android, Wear OS, TV, XR and Automotive modules. Rules: `references/rules-google-play-target-api.md`
- `google-play-data-safety` (10 rules): whether source code and SDKs match a Google Play Data safety declaration, including collection, sharing, encryption and deletion answers. Rules: `references/rules-google-play-data-safety.md`
- `google-play-permissions-and-deception` (18 rules): Google Play sensitive permission use and deceptive behavior policy items such as SMS, background location, accessibility, dynamic code download and review-environment detection. Rules: `references/rules-google-play-permissions-and-deception.md`
- `google-play-payments-and-ads` (13 rules): Google Play Payments and Ads policy conditions such as Play Billing use, steering restrictions, odds disclosure, interstitial timing and advertising ID handling. Rules: `references/rules-google-play-payments-and-ads.md`
- `google-play-families` (8 rules): Google Play Families policy conditions for child-directed Android apps, including identifiers, SDK approval, ad formats and social features. Rules: `references/rules-google-play-families.md`
- `google-play-user-data-and-deletion` (18 rules): Google Play User Data policy items such as privacy policy availability, prominent disclosure, secure transmission and account deletion. Rules: `references/rules-google-play-user-data-and-deletion.md`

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
- references/rules-google-play-target-api.md (8 rules): Google Play target API level requirements and availability rules for Android, Wear OS, TV, XR and Automotive modules
- references/rules-google-play-data-safety.md (10 rules): whether source code and SDKs match a Google Play Data safety declaration, including collection, sharing, encryption and deletion answers
- references/rules-google-play-permissions-and-deception.md (18 rules): Google Play sensitive permission use and deceptive behavior policy items such as SMS, background location, accessibility, dynamic code download and review-environment detection
- references/rules-google-play-payments-and-ads.md (13 rules): Google Play Payments and Ads policy conditions such as Play Billing use, steering restrictions, odds disclosure, interstitial timing and advertising ID handling
- references/rules-google-play-families.md (8 rules): Google Play Families policy conditions for child-directed Android apps, including identifiers, SDK approval, ad formats and social features
- references/rules-google-play-user-data-and-deletion.md (18 rules): Google Play User Data policy items such as privacy policy availability, prominent disclosure, secure transmission and account deletion
<!-- qualityguard:references:end -->
