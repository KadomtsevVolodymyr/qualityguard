# Apple App Store coverage

Sources read on 2026-11-30 with plain HTTP fetch and the Apple documentation JSON API only (no browser automation, no login). Machine evidence is in `registries/verification.json`; all verification is automated and no human has reviewed it. Section numbers are as published (guidelines page last updated October 16, 2026).

Status meanings: Covered = fully specified and statically checkable (no validators exist yet, so no row claims implemented checking); Partially covered = rules exist but part of the requirement is manual or judgment-based; Manual verification required = every rule for the section is manual-only; Not covered = section read but no rule written; Source unavailable = page could not be read.

No validator exists yet for any rule; all rules are `specified` or `manual-only`.

| Source | Section | Rule IDs | Status | verifiedOn |
|---|---|---|---|---|
| apple-app-review-guidelines | 5.1.1(i) | APL-PRV-001, APL-PRV-002 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(ii) | APL-PRV-003, APL-PRV-004, APL-PRV-005, APL-PRV-006 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(iii) | APL-PRV-007 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(iv) | APL-PRV-008 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(v) | APL-PRV-009, APL-PRV-010, APL-PRV-011 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(vii) | APL-PRV-012 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(x) | APL-PRV-013 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.2(i) | APL-PRV-014, APL-PRV-015, APL-PRV-016 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.2(ii) | APL-PRV-017 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 5.1.2(iv) | APL-PRV-018 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.2(v) | APL-PRV-019 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.3(i) | APL-PRV-020 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.3(ii) | APL-PRV-021 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.5 | APL-PRV-022 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 1.6 | APL-PRV-023 | Partially covered | 2026-11-30 |
| apple-upcoming-requirements | May 1, 2024: Approved reasons for APIs | APL-PRV-024, APL-PRV-025 | Partially covered | 2026-11-30 |
| apple-privacy-manifest | Overview (Privacy manifest files) | APL-PRV-026 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.4 | APL-PRV-027 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 1.3 | APL-KID-001 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 3.1.1 | APL-IAP-001, APL-IAP-002, APL-IAP-003, APL-IAP-004, APL-IAP-005, APL-IAP-006 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 3.1.2(a) | APL-IAP-007 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 3.1.2(c) | APL-IAP-008 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 3.1.2(b) | APL-IAP-009 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 3.1.1(a) | APL-IAP-010 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 3.1.3 | APL-IAP-011 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 3.1.5 | APL-IAP-012 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.1(b) | APL-IAP-013 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.2 | APL-IAP-014 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.3.3 | APL-IAP-015 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.1(a) | APL-MET-001, APL-MET-002 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 1.5 | APL-MET-003 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.3.1 | APL-MET-004 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.3 | APL-MET-005 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.4 | APL-MET-006 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.6 | APL-MET-007 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.7 | APL-MET-008 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.8 | APL-MET-009 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.10 | APL-MET-010 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.12 | APL-MET-011 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 2.3.9 | APL-MET-012 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 5.2.4 | APL-MET-013 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.1 | APL-TEC-001 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.2 | APL-TEC-002 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.4 | APL-TEC-003 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.5 | APL-TEC-004 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.14 | APL-TEC-005 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.18 | APL-TEC-006 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.19 | APL-TEC-007 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.13 | APL-TEC-008 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.4.2 | APL-TEC-009 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 4.2 | APL-TEC-010 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 4.2.3 | APL-TEC-011 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 4.3 | APL-TEC-012 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 4.4.1 | APL-TEC-013 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 4.5.4 | APL-TEC-014 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 4.8 | APL-TEC-015 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 1.2 | APL-TEC-016 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.3.4 | APL-TEC-017 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 5.4 | APL-TEC-018 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.6.1 | APL-TEC-019 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 2.2 | APL-TEC-020 | Manual verification required | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(ix) | APL-TEC-021 | Manual verification required | 2026-11-30 |
| apple-upcoming-requirements | April 28, 2026: SDK minimum requirements | APL-BLD-001 | Partially covered | 2026-11-30 |
| apple-upcoming-requirements | September 9, 2026: iOS and iPadOS minimum system requirements | APL-BLD-002 | Partially covered | 2026-11-30 |
| apple-upcoming-requirements | January 31, 2026: Age Rating Updates | APL-BLD-003 | Manual verification required | 2026-11-30 |
| apple-upcoming-requirements | February 17, 2025: DSA trader status required for apps in the EU | APL-BLD-004 | Manual verification required | 2026-11-30 |
| apple-upcoming-requirements | January 24, 2025: App Store Receipt Signing Intermediate Certificate | APL-BLD-005 | Partially covered | 2026-11-30 |
| apple-upcoming-requirements | February 24, 2025: APNs Certificate Update | APL-BLD-006 | Partially covered | 2026-11-30 |
| apple-upcoming-requirements | August 16, 2023: Game Center entitlement and configuration requirement | APL-BLD-007 | Partially covered | 2026-11-30 |
| apple-upcoming-requirements | February 18, 2025: Quarantine attribute in macOS apps | APL-BLD-008 | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 1.1 Objectionable Content | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 1.4 Physical Harm | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 1.7 Reporting Criminal Activity | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 2.5.3 / 2.5.6-2.5.12 / 2.5.15-2.5.17 (misc software requirements) | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 3.2 Other Business Model Issues (except 3.2.2(x)) | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 4.1 Copycats, 4.5 Apple sites, 4.7 Mini apps | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.1(vi), (viii) data compilation and password discovery | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 5.1.3(iii)-(iv) health research consent and ethics review | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 5.2.1-5.2.3, 5.2.5 intellectual property (partly via APL-MET-012) | - | Partially covered | 2026-11-30 |
| apple-app-review-guidelines | 5.5 Mobile Device Management | - | Not covered | 2026-11-30 |
| apple-app-review-guidelines | 5.6.2-5.6.4 developer identity, discovery fraud, app quality | - | Not covered | 2026-11-30 |
| apple-privacy-accessed-api-type | NSPrivacyAccessedAPIType: 5 categories, 17 reason codes | APL-PRV-024 | Covered by reference | 2026-11-30 |
| apple-third-party-sdk-requirements | SDKs that require a privacy manifest and signature | APL-PRV-025 | Covered by reference | 2026-11-30 |

## Automated verification (2026-11-30)

Records: 190 in total, 168 source-verified, 11 partially-verified, 11 unreadable (Apple and Google combined). Apple rules (85): 80 have a source-verified record, 5 only partially verified (APL-PRV-023, APL-PRV-026, APL-IAP-008, APL-IAP-006, APL-PRV-009). APL-IAP-014 and APL-IAP-010 have source-verified records for the main requirement; their second record is partial.

Corrections made: APL-IAP-006 intent narrowed to non-subscription trials; APL-PRV-009 token-revocation check marked as best practice; APL-PRV-024 and APL-PRV-025 now cite the readable required-reason, SDK list and manifest pages.

Remaining unverifiable (account state, needs App Store Connect login): privacy policy URL field, age-rating answers, Kids Category selection, review notes and demo credentials, DSA trader status, seller type and licensing, VPN enrollment, IAP product state and Game Center configuration. Also not read: region and destination lists for external purchase entitlements (URL tried returned a Page Not Found page).
