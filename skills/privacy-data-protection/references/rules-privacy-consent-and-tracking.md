# privacy-consent-and-tracking: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRV-CNS-001 Analytics and ads SDKs wait for consent where required
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App or backend integrates analytics, crash or advertising SDKs that collect user data
Intent: Initialising trackers before consent breaks regional law.
Checks:
  - Check SDK initialisation order versus consent state
  - Look for default-on collection
Mode: ai-assisted. Look in: SDK initialisation: firebase_analytics, FirebaseAnalytics, Mixpanel, Amplitude, AppsFlyer, Adjust, google_mobile_ads, MobileAds, gtag, fbq, posthog, segment | Consent state: consent, CMP, Usercentrics, OneTrust, consent_mode, ConsentMode, setConsent
FAIL when:
  - Tracking or ads SDK initialised unconditionally before any consent state is read
  - Consent default set to granted for non-essential purposes
PASS/ACCEPT when:
  - Non-essential SDK initialisation is deferred until consent is granted
  - Consent defaults to denied and the default is visible in code
  - Consent Mode configured with denied defaults and SDKs honouring it
  - SDKs initialised only after a CMP reports consent granted
  - Only strictly necessary SDKs running, e.g. crash reporting without user identifiers
Runtime check: Fresh install in a covered region: observe network traffic to tracker hosts before any consent interaction; expect none.
Exceptions:
  - Regions or purposes where consent not required and documented
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-001`

## PRV-CNS-002 Consent can be withdrawn as easily as given
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: App collects consent for non-essential processing
Intent: Withdrawal friction invalidates consent.
Checks:
  - Check settings for withdrawal and that withdrawal stops processing
Mode: ai-assisted. Look in: Settings or privacy screens: privacy, consent, preferences, tracking, analytics toggles | Consent writes: setConsent, optIn, optOut, withdraw, revoke, consent_given
FAIL when:
  - No UI path to change or withdraw non-essential consent after it was given
  - Withdraw action sets a flag but the SDK or collection keeps running
PASS/ACCEPT when:
  - Settings control revokes consent and its handler disables the related SDK or processing
  - Withdrawal reachable in about the same steps as granting
  - CMP-provided preference centre offering an equivalent revoke control
  - Opt-out toggle whose handler disables collection immediately
Runtime check: Grant consent, then revoke it in settings; confirm tracker requests stop without restarting the app.
Exceptions:
  - Strictly necessary processing
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-002`

## PRV-CNS-003 Consent choices recorded with timestamp and version
low | recommendation | fix risk low | autofix none | requires: none | confirm: Project records user consent choices
Intent: Proof of consent supports accountability.
Checks:
  - Check storage of choice, time, and notice version
Mode: ai-assisted. Look in: Consent models or tables: consent, consent_record, ConsentLog, user_consents, ConsentEvent | Migrations or schema files containing consent columns
FAIL when:
  - Consent stored as a bare boolean with no timestamp or version
  - Consent gating processing but never persisted server-side
PASS/ACCEPT when:
  - Records include choice, time and notice version
  - Retention for consent records documented
  - Managed CMP that stores consent receipts with timestamp and version and can export them
  - Consent kept as a versioned event log
Human evidence needed: CMP vendor console or consent log export showing receipts with timestamp and policy version, when consent is handled by a managed CMP.
Exceptions:
  - Non-consent legal bases
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-003`

## PRV-CNS-004 iOS tracking transparency honoured
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App reads the advertising identifier (IDFA) or performs tracking on iOS
Intent: Tracking without ATT authorization violates platform policy.
Checks:
  - Check ATT prompt before IDFA use and graceful denial
Mode: ai-assisted. Look in: Info.plist key NSUserTrackingUsageDescription | Calls: ATTrackingManager, requestTrackingAuthorization, trackingAuthorizationStatus, advertisingIdentifier, ASIdentifierManager | Ad SDK configuration flags that reference ATT status
FAIL when:
  - Advertising identifier read with no check of ATT status
  - Usage description missing, or describes a purpose the app does not perform
PASS/ACCEPT when:
  - Identifier access gated on authorized status
  - Denied path uses non-tracking identifiers only
  - Ad SDK that checks ATT status itself and returns no identifier when denied
  - App with no IDFA access and no tracking domains
Runtime check: Deny the ATT prompt on a test device and confirm no advertising identifier appears in outgoing requests.
Exceptions:
  - Apps not performing tracking
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-004`

## PRV-CNS-005 Permission requests are contextual with accurate purpose strings
low | recommendation | fix risk low | autofix none | requires: runtimePermissions
Intent: Prompts at launch without context reduce informed choice and are misleading.
Checks:
  - Check timing and text of permission requests
Mode: ai-assisted. Look in: iOS Info.plist usage keys: NSCameraUsageDescription, NSLocationWhenInUseUsageDescription, NSPhotoLibraryUsageDescription, NSMicrophoneUsageDescription, NSContactsUsageDescription | Android: requestPermissions, ActivityResultContracts.RequestPermission, permission_handler, Permission.camera, Permission.location | Startup or onboarding code that triggers permission requests
FAIL when:
  - Camera or location permission requested at launch with no feature use
  - Purpose string generic or names a feature the app does not have
PASS/ACCEPT when:
  - Each permission requested from the feature that needs it
  - Purpose strings describe the actual use
  - Permission requested on first use of the feature, optionally preceded by an in-app rationale
  - Purpose strings specific to the feature that needs the permission
Runtime check: Cold start a fresh install and do not open any feature; confirm no system permission prompt appears.
Exceptions:
  - Core-function permissions
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-005`

## PRV-CNS-006 Third-party SDK data practices inventoried
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Teams must know what each SDK collects.
Checks:
  - Check inventory of SDKs with data types and processors
Mode: ai-assisted. Look in: Dependency manifests: pubspec.yaml, package.json, Podfile, build.gradle, build.gradle.kts, Package.swift | Inventory or declaration files: sbom*, third-party*, PrivacyInfo.xcprivacy, data safety notes
FAIL when:
  - Data-collecting SDKs present with no inventory entry
  - Inventory data types disagree with the declared privacy details
PASS/ACCEPT when:
  - Every data-collecting SDK has a recorded purpose and data types
  - Privacy declarations match the SDK list
  - Inventory kept in a documented SBOM or processor register that covers every SDK
  - Platform-only libraries with no data collection (e.g. UI widget packages)
Human evidence needed: App Store privacy details and Google Play Data safety form compared with the SDK inventory, provided by the account owner.
Exceptions:
  - Platform-only libraries
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-006`

## PRV-CNS-007 Marketing communications require opt in
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: App or backend sends marketing email or push messages
Intent: Email and push marketing needs valid permission.
Checks:
  - Check opt in flags and unsubscribe
Mode: ai-assisted. Look in: Marketing send code: sendMarketing, newsletter, campaign, promo, marketingEmail, mailchimp, sendgrid, braze, onesignal tags | Opt-in fields: marketingOptIn, subscribed, newsletter_consent, optIn defaults in schema or forms | Unsubscribe routes: unsubscribe, optOut, preferences
FAIL when:
  - Marketing send path that does not check the opt-in flag
  - Marketing opt-in defaults to true
PASS/ACCEPT when:
  - Sends gated on explicit opt-in
  - Unsubscribe updates state and sends stop
  - Provider-managed preference centre with recorded opt-in
  - Soft opt-in for existing customers, documented for the messages sent
Runtime check: Unsubscribe through the link, then run the marketing send job for that account; confirm no message is delivered.
Exceptions:
  - Transactional messages
Full procedure and acceptance criteria: `qualityguard rules explain PRV-CNS-007`
