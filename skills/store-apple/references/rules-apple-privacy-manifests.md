# apple-privacy-manifests: rule instructions

Generated from the rule registry. Do not edit by hand.

## APL-PRV-003 Consent obtained before collecting user or usage data
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Apple requires consent before collecting user or usage data, even when data is anonymous (5.1.1(ii)).
Checks:
  - Trace analytics, crash-reporting and identifier initialisation to see whether they run before any consent decision.
  - Confirm runtime that no network call carrying user or usage data fires before consent.
Mode: ai-assisted. Look in: lib/main.dart | ios/Runner/AppDelegate.swift | **/*AppDelegate* | **/*.swift | **/*.dart | **/*consent* | **/*analytics* | **/*tracking*
FAIL when:
  - Analytics or ad SDK sends events before any consent prompt is shown or accepted.
PASS/ACCEPT when:
  - Data collection is gated behind the consent decision.
  - Collection deferred until the user accepts in a consent step.
  - Only strictly necessary technical data collected before consent.
Runtime check: On a fresh install, before accepting any consent prompt, capture outgoing network traffic and confirm no analytics or ad endpoints are contacted.
Exceptions:
  - Data strictly necessary to deliver a user-requested function.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-003`

## APL-PRV-004 Paid functionality does not depend on granting data access
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, purchases
Intent: 5.1.1(ii) states paid functionality may not depend on the user granting data access.
Checks:
  - Check that purchase and entitlement flows never gate on analytics, tracking, contacts or similar data consent.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*paywall* | **/*premium* | **/*feature* | **/*permission*
FAIL when:
  - Paid feature blocked until contacts, location or tracking permission is granted.
PASS/ACCEPT when:
  - Paid features function without granting data access.
  - Paid feature that works without data permissions, with a permission only needed for an optional extra.
Exceptions:
  - Features whose function inherently needs the data, for example a navigation feature needing location.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-004`

## APL-PRV-005 Easy way to withdraw data consent
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Users must be able to withdraw consent easily (5.1.1(ii)).
Checks:
  - Locate a settings control that revokes consent and verify it stops the related collection.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*settings* | **/*privacy* | **/*consent* | **/*delete*
FAIL when:
  - Consent granted in onboarding with no way to withdraw in the app.
  - Withdrawal sets a flag that collection code ignores.
PASS/ACCEPT when:
  - A reachable withdraw control that stops the related collection.
  - A consent management SDK whose preference center is reachable from settings.
Runtime check: Grant consent, then withdraw it in settings and confirm the related analytics or tracking calls stop.
Exceptions:
  - Consent managed entirely through system permissions, which the user can revoke in iOS Settings.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-005`

## APL-PRV-006 Permission purpose strings are specific and truthful
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, runtimePermissions
Intent: 5.1.1(ii) requires clear purpose strings; placeholder or generic strings invite rejection.
Checks:
  - Read every Info.plist usage-description key and compare with the feature that triggers the prompt.
  - Flag empty, placeholder or copy-pasted strings.
Mode: ai-assisted. Look in: ios/Runner/Info.plist | ios/Podfile | ios/Podfile.lock | pubspec.yaml | **/*.swift | **/*.m | **/*.entitlements | ios/**/*.xcprivacy
FAIL when:
  - API used with no matching usage description key.
  - Usage description empty, generic or unrelated to the feature.
PASS/ACCEPT when:
  - Every used privacy-sensitive API has a specific, truthful purpose string.
  - Usage description provided through a plugin's documented Info.plist keys.
  - Purpose strings localized in the app's language resources.
Exceptions:
  - Strings supplied through localized InfoPlist.strings files; check the localized copies instead.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-006`

## APL-PRV-007 Request only data relevant to core functionality
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, runtimePermissions
Intent: 5.1.1(iii) requires data minimization and prefers out-of-process pickers or the share sheet.
Checks:
  - List requested permissions and entitlements; for each, identify the feature that needs it and whether a picker would suffice.
Mode: ai-assisted. Look in: ios/Runner/Info.plist | **/*.swift | **/*.dart | **/*permission* | **/*location* | **/*contact* | **/*photo*
FAIL when:
  - Permission requested at launch for a feature the user may never use.
  - Data requested that no feature consumes.
PASS/ACCEPT when:
  - Each permission is requested in context and used by a feature.
  - Permission requested in context when the feature that needs it is first used.
Exceptions:
  - Features whose function needs continuous or broad access, with the reason documented.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-007`

## APL-PRV-008 Alternatives offered when the user declines access
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, runtimePermissions
Intent: 5.1.1(iv) forbids forcing consent and expects alternatives such as manual address entry.
Checks:
  - Exercise the denied-permission path for each prompt and confirm the app stays usable or offers an alternative.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*permission* | **/*location* | **/*camera* | **/*photo* | **/*contact*
FAIL when:
  - App unusable after denial with no alternative.
  - Repeated permission prompts after denial.
PASS/ACCEPT when:
  - Denied state has an alternative path and no loop.
  - Denied state showing an explanatory message with a button to open settings, plus a working alternative.
Runtime check: Deny each permission in turn and confirm the app stays usable through an alternative path.
Exceptions:
  - Apps whose entire purpose is the denied capability, such as a camera-only scanner.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-008`

## APL-PRV-012 SafariViewController is visible and not used to track
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.1(vii) requires SafariViewController to be visibly presented, never hidden or used for tracking.
Checks:
  - Find SFSafariViewController instantiations and confirm they are presented on screen with visible chrome.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.dart | **/*.kt | pubspec.yaml | **/*webview* | **/*safari*
FAIL when:
  - Hidden or zero-size Safari view controller.
  - Safari view used to collect tracking data without consent.
PASS/ACCEPT when:
  - Visible, user-initiated Safari view used for its intended content.
  - Safari view presented modally to show a policy or sign-in page.
Exceptions:
  - None for hidden use.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-012`

## APL-PRV-014 Permission obtained before sharing personal data, including with third-party AI
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.2(i) requires disclosure and explicit permission before personal data is used, transmitted or shared, including with third-party AI.
Checks:
  - List outbound calls carrying personal data to third parties and verify a disclosure and consent step precedes each.
Mode: ai-assisted. Look in: pubspec.yaml | ios/Podfile.lock | Package.resolved | **/*.swift | **/*.dart | **/*api* | **/*http* | **/*analytics* | **/*ai* | **/*llm*
FAIL when:
  - Personal data sent to a third party before any consent or permission step.
  - Third-party AI provider receives user content with no disclosure step.
PASS/ACCEPT when:
  - Every third-party transfer of personal data is gated by a consent or permission step.
  - Data sent to a processor on the developer's behalf with consent shown before sending.
  - Data kept on device and not transmitted.
Runtime check: Use the app's main flows with a proxy and confirm personal data reaches third-party hosts only after the consent step.
Exceptions:
  - Processors acting on your behalf may be covered by the privacy policy depending on counsel's reading; flag for human review.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-014`

## APL-PRV-015 App Tracking Transparency used when tracking
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.1.2(i) directs apps that track to use App Tracking Transparency.
Checks:
  - Detect tracking SDKs or advertising-identifier use and confirm an ATT request precedes it.
  - Whether your data flows count as tracking is a legal determination.
Mode: ai-assisted. Look in: ios/Runner/Info.plist | **/*.swift | **/*.m | **/*.dart | pubspec.yaml | ios/Podfile.lock | **/*.xcprivacy | **/*tracking* | **/*idfa* | **/*attribution* | **/*ads*
FAIL when:
  - IDFA or tracking SDK active with no ATT request.
  - ATT request present but tracking runs when status is denied.
PASS/ACCEPT when:
  - ATT request precedes tracking and denied status disables it, or no tracking is present.
  - No tracking API used and no IDFA access.
  - Tracking limited to first-party analytics that does not link data across apps or sites.
Runtime check: Deny the ATT prompt on a fresh install and confirm no IDFA-based or cross-app tracking traffic is sent.
Exceptions:
  - Apps that do not track as defined by Apple.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-015`

## APL-PRV-016 App functions without enabling push, location or tracking
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, runtimePermissions
Intent: 5.1.2(i) states apps may not require enabling system features such as push, location or tracking to access functionality.
Checks:
  - Deny each system permission and verify non-dependent functionality remains reachable.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*permission* | **/*push* | **/*location* | **/*tracking* | **/*onboarding*
FAIL when:
  - Core screens unreachable until push, location or tracking is granted.
PASS/ACCEPT when:
  - Core functionality is available with each permission denied.
  - Feature that needs location shows a request in context and remains usable without it, with a reason shown.
Runtime check: Deny push, location and tracking, then confirm the core features are still reachable.
Exceptions:
  - Features whose function is the system feature itself, e.g. location-based navigation.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-016`

## APL-PRV-024 Required-reason API usage has approved declared reasons
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: Approved reason codes and categories are checked against Apple's current required-reason documentation, which was read on 2026-11-30 from Apple's documentation JSON (see registries/verification.json)
Intent: Upcoming Requirements (May 1, 2024) says apps must include approved reasons for the listed required-reason APIs to upload to App Store Connect.
Checks:
  - Find usages of file timestamp, system boot time, disk space, active keyboard and user defaults APIs.
  - Verify the privacy manifest declares an approved reason for each; the categories are file timestamp, system boot time, disk space, active keyboards and user defaults, and each reason must come from the list in Apple's NSPrivacyAccessedAPIType documentation.
Mode: ai-assisted. Look in: ios/Runner/PrivacyInfo.xcprivacy | **/*.xcprivacy | **/*.swift | **/*.m | **/*.dart | ios/Podfile.lock | Package.resolved
FAIL when:
  - Required-reason API used with no NSPrivacyAccessedAPITypes entry.
  - Reason code that does not match the call's approved reason.
PASS/ACCEPT when:
  - Every required-reason API call in app code has a matching declared reason.
  - Declared reason that matches the documented approved reason for the call.
  - No required-reason API calls in app code and in shipped SDKs.
Exceptions:
  - None for first-party code.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-024`

## APL-PRV-025 Bundled third-party SDK code also covered by declared reasons
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: Third-party SDK privacy manifests are present in the shipped framework bundles
Intent: The same Upcoming Requirements entry states the approved-reasons requirement includes code from third-party SDKs.
Checks:
  - Scan bundled frameworks for required-reason API symbols and check each SDK ships a manifest or the app manifest covers it.
Mode: ai-assisted. Look in: ios/Podfile.lock | Package.resolved | pubspec.lock | ios/Pods/**/PrivacyInfo.xcprivacy | **/*.framework/PrivacyInfo.xcprivacy | **/*.xcframework
FAIL when:
  - Bundled SDK with required-reason API use and no manifest, with no reason declared in the app.
PASS/ACCEPT when:
  - Every bundled SDK either ships a manifest or is confirmed to use no required-reason APIs.
  - SDK that ships a privacy manifest declaring its reasons.
  - SDK that calls no required-reason APIs.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-025`

## APL-PRV-026 Privacy manifest consistent with disclosed data practices
medium | recommendation | fix risk moderate | autofix none | requires: mobileApp | confirm: Manifest keys follow Apple's Privacy manifest files documentation, read on 2026-11-30; alignment with the policy and nutrition label is a recommendation
Intent: Keeping the app's privacy manifest aligned with the privacy policy and nutrition-label answers avoids contradictory disclosures.
Checks:
  - Compare manifest-declared data types and tracking domains with SDK behavior and with policy text. Manifest key semantics are in Apple's Privacy manifest files documentation; the alignment goal itself is a recommendation, not stated there.
Mode: ai-assisted. Look in: ios/Runner/PrivacyInfo.xcprivacy | **/*.xcprivacy | ios/Runner.xcodeproj/project.pbxproj | lib/**/*.dart | **/*analytics* | **/*ads*
FAIL when:
  - Manifest missing while the app collects data or uses required-reason APIs.
  - Manifest tracking flag false while a tracking SDK is active.
PASS/ACCEPT when:
  - Manifest exists and matches the code's data collection.
  - Manifest that declares only the data types actually collected.
Human evidence needed: A human compares the PrivacyInfo.xcprivacy content with the App Privacy answers in App Store Connect for the app and records any difference.
Exceptions:
  - App Store Connect nutrition-label answers are manual-only.
Full procedure and acceptance criteria: `qualityguard rules explain APL-PRV-026`
