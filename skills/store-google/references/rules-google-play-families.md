# google-play-families: rule instructions

Generated from the rule registry. Do not edit by hand.

## GPL-FAM-001 Target audience declared accurately
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App may appeal to children (characters, cartoon imagery, child-oriented copy)
Intent: Declare target age groups; child-appealing imagery can influence Google's assessment.
Checks:
  - Review declaration against UI and marketing; console state is manual.
Mode: manual. Look in: res/drawable, assets and images for characters and cartoon art | strings.xml and listing copy aimed at children | onboarding and home screens
FAIL when:
  - Child-appealing design with an adults-only or inaccurate target audience declaration
PASS/ACCEPT when:
  - Target audience declaration reflects the app design
  - Adults-only app with no child-appealing design
Human evidence needed: Play Console: target audience and content (App content, Target audience; verify menu path). Supply the age groups selected and a screenshot of the saved answer.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-001`

## GPL-FAM-002 Child-directed apps avoid advertising identifiers
critical | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App targets children only (child-directed, not mixed audience)
Intent: Apps solely targeting children must not transmit AAID or listed device identifiers and should not request AD_ID at API 33+.
Checks:
  - Check manifest for AD_ID and SDK identifier use.
Mode: ai-assisted. Look in: **/AndroidManifest.xml and merged manifests for com.google.android.gms.permission.AD_ID | AdvertisingIdClient and getAdvertisingIdInfo calls | ANDROID_ID, Build.SERIAL, IMEI and similar identifier reads in app and SDK configuration
FAIL when:
  - AD_ID permission present in the release manifest of a child-only app
  - Advertising or device identifier transmitted by a child-only build
PASS/ACCEPT when:
  - No AD_ID permission and no identifier transmission in the child-only build
  - AD_ID entry removed in the merged manifest with tools:node=remove
  - Mixed-audience apps, which are covered by GPL-FAM-004 instead
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-002`

## GPL-FAM-003 Only approved SDKs in child-directed apps
critical | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App targets children only (child-directed, not mixed audience)
Intent: Child-only apps may include only APIs and SDKs approved for child-directed services.
Checks:
  - List SDKs; approval status needs SDK documentation or Google list (manual).
Mode: ai-assisted. Look in: dependencies in build.gradle and build.gradle.kts for the child-directed flavor | dependencies in pubspec.yaml and Podfile | SDK initialization calls in Application classes and main entry points
FAIL when:
  - Active SDK in a child-only build has no approval evidence
PASS/ACCEPT when:
  - Every active SDK in the child-only build has approval evidence
  - Mixed-audience app that keeps non-approved SDKs behind a neutral age screen (source exception)
Human evidence needed: For each SDK: child-directed approval status from the vendor's documentation or Google's published approved SDK list. The list was not read for this rule; the developer supplies the evidence per SDK.
Exceptions:
  - Mixed audiences behind a neutral age screen.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-003`

## GPL-FAM-004 Ads to children use self-certified SDKs without interest-based targeting
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App shows ads to children or in a child-directed context
Intent: Use only Families Self-Certified Ads SDKs and no interest-based advertising or remarketing for these users.
Checks:
  - Inspect ad SDK configuration.
Mode: ai-assisted. Look in: setTagForChildDirectedTreatment, tagForChildDirectedTreatment, setTagForUnderAgeOfConsent | non-personalized ads settings: nonPersonalizedAds, npa, RequestConfiguration | ad SDK initialization and remarketing or audience configuration
FAIL when:
  - Ads shown to children through an SDK that is not self-certified
  - Personalized or interest-based ads shown to child users
PASS/ACCEPT when:
  - Only self-certified SDKs serve child users, with non-personalized settings
  - Ads served only through Families Self-Certified Ads SDKs with non-personalized settings
Human evidence needed: Families Self-Certified Ads SDK membership for each ad SDK, from Google's published list (not read for this audit) or the SDK vendor. The developer supplies the evidence.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-004`

## GPL-FAM-005 Prohibited ad formats absent for child audiences
medium | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App shows ads to children
Intent: Formats such as launch interstitials, undismissible full-screen ads and deceptive designs are prohibited.
Checks:
  - Review triggers and dismiss timing; rewarded ads must close after 5 seconds.
Mode: ai-assisted. Look in: InterstitialAd, showInterstitial, RewardedAd, FullScreenContentCallback | ad calls in onCreate, splash, app start and screen transitions | dismiss, close and skip controls and their timing
FAIL when:
  - Full-screen ad at app launch or splash
  - Full-screen ad cannot be dismissed
  - Rewarded ad does not close after 5 seconds
  - Ad design disguises itself as a functional control
PASS/ACCEPT when:
  - None of the listed prohibited formats is present
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-005`

## GPL-FAM-006 Child-only apps request no location
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App targets children only (child-directed, not mixed audience)
Intent: Child-only apps may not request location permission or collect precise location.
Checks:
  - Search manifest and code.
Mode: ai-assisted. Look in: ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION, ACCESS_BACKGROUND_LOCATION in merged manifests | requestLocationUpdates, FusedLocationProviderClient, CLLocationManager, Geolocator, navigator.geolocation
FAIL when:
  - Location permission in the child-only release manifest
  - Precise location collected by a child-only build
PASS/ACCEPT when:
  - No location permission and no location API calls in the child-only build
  - Mixed-audience apps, which are not covered by this rule
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-006`

## GPL-FAM-007 Social features for children have safety reminder and adult action
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App has social features with freeform exchange for children (chat, comments, posts, messages)
Intent: Freeform exchange needs an online-safety reminder, adult action before sharing personal info and adult controls.
Checks:
  - Find the reminder and age gate.
Mode: ai-assisted. Look in: chat, comment, message, post, friend and follow screens and routes | online safety reminder strings and screens | age gate, date of birth, parental consent and parental control code
FAIL when:
  - Freeform exchange without an online-safety reminder
  - No adult action required before personal information is shared
  - No adult controls
PASS/ACCEPT when:
  - All three controls exist for every freeform exchange feature
  - Apps with no freeform exchange features
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-007`

## GPL-FAM-008 Families app is not a bare WebView wrapper
medium | conditional | fix risk moderate | autofix none | requires: mobileApp, webViewContent | confirm: App targets children and may wrap a website
Intent: Don't wrap a website in a WebView or make affiliate traffic the primary purpose without owner permission.
Checks:
  - Estimate native versus web content.
Mode: ai-assisted. Look in: WebView, WebViewClient, WebChromeClient, loadUrl, loadDataWithBaseURL | WebView-only activities and fragments versus native screens | affiliate or tracking link handling
FAIL when:
  - Bare WebView wrapper around a website as the whole app
  - Affiliate traffic is the primary purpose without owner permission
PASS/ACCEPT when:
  - Native functionality exists, or owner permission for the wrapped site is recorded
  - Native app with a WebView for secondary content
Human evidence needed: If a wrapped website is owned by another party, the developer supplies the written owner permission.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-FAM-008`
