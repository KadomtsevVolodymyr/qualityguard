# Google Play coverage

Sources read on 2026-11-30 with plain HTTP fetch of the raw page HTML only (no browser automation, no login); section names are the headings as published. Machine evidence is in `registries/verification.json`; all verification is automated and no human has reviewed it. Payments policy section numbers come from the ordered-list numbering in the page HTML.

Status meanings: Covered = fully specified and statically checkable (no validators exist yet, so no row claims implemented checking); Partially covered = rules exist but part of the requirement is manual or judgment-based; Manual verification required = every rule for the section is manual-only; Not covered = section read but no rule written; Source unavailable = page could not be read.

No validator exists yet for any rule; all rules are `specified` or `manual-only`.

| Source | Section | Rule IDs | Status | verifiedOn |
|---|---|---|---|---|
| google-play-target-api-help | Target API Level Requirements (Starting August 31, 2026) | GPL-TGT-001, GPL-TGT-002, GPL-TGT-003 | Partially covered | 2026-11-30 |
| google-play-target-api-help | App Availability Requirements | GPL-TGT-004 | Partially covered | 2026-11-30 |
| google-play-target-api-help | Extension Process | GPL-TGT-005 | Manual verification required | 2026-11-30 |
| google-play-target-sdk | Check and update your SDKs and libraries | GPL-TGT-006 | Partially covered | 2026-11-30 |
| google-play-target-sdk | Migrate from Android 12 and higher (API level 31) to a more recent version | GPL-TGT-007 | Manual verification required | 2026-11-30 |
| google-play-permissions-policy | Upcoming Changes | GPL-TGT-008 | Partially covered | 2026-11-30 |
| google-play-data-safety | Who must complete the form | GPL-DSF-001 | Manual verification required | 2026-11-30 |
| google-play-data-safety | Accuracy | GPL-DSF-002, GPL-DSF-008 | Partially covered | 2026-11-30 |
| google-play-data-safety | What must be declared | GPL-DSF-003, GPL-DSF-004, GPL-DSF-005, GPL-DSF-006, GPL-DSF-009 | Partially covered | 2026-11-30 |
| google-play-data-safety | Data deletion | GPL-DSF-007 | Manual verification required | 2026-11-30 |
| google-play-user-data-policy | Data Safety Section | GPL-DSF-010 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | Privacy Policy | GPL-PRV-001, GPL-PRV-002, GPL-PRV-003 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | Prominent Disclosure and Consent | GPL-PRV-004, GPL-PRV-005, GPL-PRV-010 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | Personal and Sensitive User Data | GPL-PRV-006, GPL-PRV-007, GPL-PRV-008 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | Persistent Device Identifiers | GPL-PRV-009 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | App Set ID | GPL-PRV-011 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | Restrictions on Sensitive Data Access | GPL-PRV-012 | Partially covered | 2026-11-30 |
| google-play-user-data-policy | EU-U.S., UK, and Swiss Data Privacy Frameworks | GPL-PRV-013 | Manual verification required | 2026-11-30 |
| google-play-account-deletion | In-app path | GPL-ACD-001 | Partially covered | 2026-11-30 |
| google-play-account-deletion | Web link | GPL-ACD-002 | Manual verification required | 2026-11-30 |
| google-play-user-data-policy | Account Deletion | GPL-ACD-003 | Partially covered | 2026-11-30 |
| google-play-account-deletion | Scope of deletion | GPL-ACD-004, GPL-ACD-005 | Partially covered | 2026-11-30 |
| google-play-payments-policy | Section 2 (In-app purchases) | GPL-PAY-001 | Partially covered | 2026-11-30 |
| google-play-payments-policy | Section 1 (Digital app downloads) | GPL-PAY-002 | Manual verification required | 2026-11-30 |
| google-play-payments-policy | Section 4 (Steering) | GPL-PAY-003 | Partially covered | 2026-11-30 |
| google-play-payments-policy | Section 5 (Virtual currency) | GPL-PAY-004 | Partially covered | 2026-11-30 |
| google-play-payments-policy | Section 6 (Pricing and subscription disclosure) | GPL-PAY-005 | Partially covered | 2026-11-30 |
| google-play-payments-policy | Section 7 (Randomized items) | GPL-PAY-006 | Partially covered | 2026-11-30 |
| google-play-payments-policy | Sections 8 and 9 (Alternative billing and external offers) | GPL-PAY-007 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | SMS and Call Log | GPL-PRM-001 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | Background Location | GPL-PRM-002, GPL-PRM-003 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | All Files Access (MANAGE_EXTERNAL_STORAGE) | GPL-PRM-004 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | QUERY_ALL_PACKAGES | GPL-PRM-005 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | Photo and Video Permissions | GPL-PRM-006 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | Accessibility API | GPL-PRM-007 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | VPN Service | GPL-PRM-008 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | Exact Alarms | GPL-PRM-009 | Partially covered | 2026-11-30 |
| google-play-permissions-policy | Full-Screen Intent (USE_FULL_SCREEN_INTENT) | GPL-PRM-010 | Partially covered | 2026-11-30 |
| google-play-ads-policy | Disruptive Ads | GPL-ADS-001 | Partially covered | 2026-11-30 |
| google-play-ads-policy | Interstitial Rules (Better Ads Experiences) | GPL-ADS-002 | Partially covered | 2026-11-30 |
| google-play-ads-policy | Ads Outside the App, System Features, and Device Interference | GPL-ADS-003 | Partially covered | 2026-11-30 |
| google-play-ads-policy | Android Advertising ID (AAID) Usage | GPL-ADS-004 | Partially covered | 2026-11-30 |
| google-play-ads-policy | In-App Context and Content Rating | GPL-ADS-005 | Manual verification required | 2026-11-30 |
| google-play-program-policy-center | Ads | GPL-ADS-006 | Manual verification required | 2026-11-30 |
| google-play-families-policy | Target audience and content | GPL-FAM-001 | Manual verification required | 2026-11-30 |
| google-play-families-policy | Advertising ID and device identifiers | GPL-FAM-002 | Partially covered | 2026-11-30 |
| google-play-families-policy | APIs and SDKs | GPL-FAM-003 | Partially covered | 2026-11-30 |
| google-play-families-policy | Ads and monetization | GPL-FAM-004 | Partially covered | 2026-11-30 |
| google-play-families-policy | Prohibited ad formats | GPL-FAM-005 | Partially covered | 2026-11-30 |
| google-play-families-policy | Location and Bluetooth | GPL-FAM-006 | Partially covered | 2026-11-30 |
| google-play-families-policy | Social apps and features | GPL-FAM-007 | Partially covered | 2026-11-30 |
| google-play-families-policy | App content and functionality | GPL-FAM-008 | Partially covered | 2026-11-30 |
| google-play-deceptive-behavior | Misleading Claims | GPL-DEC-001 | Manual verification required | 2026-11-30 |
| google-play-deceptive-behavior | Deceptive Device Settings Changes | GPL-DEC-002 | Partially covered | 2026-11-30 |
| google-play-deceptive-behavior | Behavior Transparency | GPL-DEC-003, GPL-DEC-004, GPL-DEC-005 | Partially covered | 2026-11-30 |
| google-play-deceptive-behavior | Overview | GPL-DEC-006 | Partially covered | 2026-11-30 |
| google-play-program-policy-center | Sign-in Details | GPL-DEC-007 | Manual verification required | 2026-11-30 |
| google-play-program-policy-center | Content Ratings | GPL-DEC-008 | Manual verification required | 2026-11-30 |
| google-play-program-policy-center | Restricted Content, Intellectual Property, Malware, Impersonation, Mobile Unwanted Software, Store Listing and Promotion, Spam and Functionality | - | Not covered | 2026-11-30 |
| google-play-program-policy-center | Use of SDKs In Apps policy (linked page, not read) | - | Source unavailable | none |
| google-play-subscriptions-policy | Subscriptions policy (read; no rule yet) | - | Not covered | 2026-11-30 |
| google-play-permissions-declaration | Declare permissions for your app (replaces 404 article) | GPL-PRM-001, GPL-PRM-002, GPL-PRM-004, GPL-PRM-005, GPL-PRM-010 | Partially covered | 2026-11-30 |
| google-play-families-self-certified-ads-sdk | Families Self-Certified Ads SDK Program (read; per-version status is on the unreadable SDK Index) | GPL-FAM-004 | Partially covered | 2026-11-30 |

## Automated verification (2026-11-30)

Google rules (75): 71 have a source-verified record, 4 only partially verified (GPL-TGT-006, GPL-DEC-004, GPL-DEC-005, GPL-ACD-005). No rule was contradicted.

Corrections made: section references fixed to the published headings for about 55 rules; GPL-ACD-005 changed from must to should; GPL-TGT-003 effective date set to 2025-08-31 for Android TV (XR remains 2026-08-31); GPL-PAY-007 now cites the user choice billing country list.

Read but with no rule yet: Subscriptions policy, Play Billing Library version 7 deadline of August 31, 2026, 16 KB page size requirement from February 1, 2027.

Unreadable: Play SDK Index (script-rendered), the permissions declaration article answer/9877467 (HTTP 404), former Use of SDKs URL (replaced by answer/13326895) answer/10504081 (HTTP 404), and Play Console state (Data safety, Ads, Sign-in, Target audience and rating declarations, Policy status extension forms, permission declaration approvals, program enrollment), which needs a developer login.
