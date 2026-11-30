# google-play-target-api: rule instructions

Generated from the rule registry. Do not edit by hand.

## GPL-TGT-001 New mobile apps and updates target API level 36
critical | mandatory | fix risk high | autofix none | requires: mobileApp | confirm: App is a phone or tablet app, not Wear OS, Android Automotive, Android TV or Android XR
Intent: From August 31, 2026 new apps and updates must target Android 16 (API 36) or higher to be submitted.
Checks:
  - Read targetSdk in the app module Gradle files or merged manifest of release variants.
Mode: ai-assisted. Look in: android/app/build.gradle and build.gradle.kts: targetSdk, targetSdkVersion | productFlavors and buildTypes that ship to Play | merged release manifest or build output with android:targetSdkVersion
FAIL when:
  - Release targetSdk below 36 for a shipped flavor
PASS/ACCEPT when:
  - Release targetSdk is 36 or higher for every shipped flavor
  - Library modules with their own targetSdk that do not ship in the app
Human evidence needed: Whether the app is permanently private, or has an extension to November 1, 2026, is account state in Play Console (Policy status page; verify location). The audit cannot read it; the developer supplies the status.
Exceptions:
  - Permanently private organization-internal apps; apps granted an extension to November 1, 2026 (account state, manual).
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-001`

## GPL-TGT-002 Wear OS and Automotive OS apps target API level 35
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App is a Wear OS or Android Automotive OS app
Intent: Wear OS and Android Automotive OS new apps and updates need Android 15 (API 35) or higher from August 31, 2026.
Checks:
  - Read targetSdk of the Wear OS or Automotive module.
Mode: ai-assisted. Look in: uses-feature android.hardware.type.watch or android.hardware.type.automotive in manifests | com.google.android.wearable or car app library dependencies | build.gradle targetSdk in the watch or automotive module
FAIL when:
  - Wear OS or Automotive module ships with targetSdk below 35
PASS/ACCEPT when:
  - Wear OS or Automotive module targets 35 or higher
  - Phone modules in the same project, which are covered by GPL-TGT-001
Exceptions:
  - Permanently private apps.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-002`

## GPL-TGT-003 Android TV and XR apps target API level 34
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App is an Android TV or Android XR app
Intent: Android TV (since August 31, 2025) and Android XR (from August 31, 2026) new apps and updates need Android 14 (API 34) or higher.
Checks:
  - Read targetSdk of the TV or XR module.
Mode: ai-assisted. Look in: uses-feature android.software.leanback or android.hardware.type.television in manifests | XR feature declarations in manifests | build.gradle targetSdk in the TV or XR module
FAIL when:
  - TV or XR module ships with targetSdk below 34
PASS/ACCEPT when:
  - TV or XR module targets 34 or higher
  - Phone modules in the same project, which are covered by GPL-TGT-001
Exceptions:
  - Permanently private apps.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-003`

## GPL-TGT-004 Existing apps keep availability by targeting API level 35
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App was already published before the current target level requirement
Intent: Existing apps below API 35 remain available only to devices on Android versions at or below their target.
Checks:
  - Read targetSdk.
  - Current availability to new users is a Play Console fact and is manual.
Mode: ai-assisted. Look in: build.gradle targetSdk for the currently published release | release notes or changelog for the published version
FAIL when:
  - Published targetSdk below 35 with no recorded decision on reduced availability
PASS/ACCEPT when:
  - Published targetSdk is 35 or higher, or the reduced availability is a recorded decision
  - Intentional legacy build for older devices (source false-positive indicator)
  - Private apps and apps with a granted extension (source exceptions)
Human evidence needed: Play Console: current availability and device eligibility for the published release (verify menu path). Supply the availability status and, if the app stays below 35, the recorded decision.
Exceptions:
  - Private apps; apps with extension; per-platform thresholds listed in the source (Wear OS 34, TV 33, XR 34, Automotive 32).
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-004`

## GPL-TGT-005 Extension request recorded when target level cannot be met
medium | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App targets below the required API level
Intent: Developers who need more time may request an extension to November 1, 2026 through the Policy status page.
Checks:
  - Confirm extension status in Play Console. This is account state and is never inferred from code.
Mode: manual. Look in: none in source; the extension status is held in Play Console
FAIL when:
  - Below the required target with no extension or compliance decision recorded
  - Extension granted but its window has passed and the app still targets below the level
PASS/ACCEPT when:
  - App meets the required level, or a recorded extension decision covers it
  - App already meets the required target level
Human evidence needed: Play Console: Policy status page entries for the app, with extension request and grant status (verify location). Supply the status text and its date. The extension window dates come from the rule text; the source page was not re-read for this audit.
Exceptions:
  - Apps already compliant.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-005`

## GPL-TGT-006 Dependencies and SDKs support the targeted API level
medium | recommendation | fix risk moderate | autofix none | requires: mobileApp | confirm: App ships third-party SDKs or libraries
Intent: The developer.android.com guidance advises checking that third-party SDK dependencies support the newly targeted level.
Checks:
  - List dependencies and flag ones whose release notes do not mention the new level or that are far out of date.
Mode: ai-assisted. Look in: dependencies in build.gradle, build.gradle.kts, libs.versions.toml, pubspec.yaml, Podfile.lock
FAIL when:
  - Outdated dependency whose release notes do not cover the targeted level and no update decision exists
PASS/ACCEPT when:
  - Dependencies are current for the targeted level or have a recorded update decision
  - SDK that requires no behavior changes for the targeted level (source false-positive indicator)
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-006`

## GPL-TGT-007 Behaviour changes for the targeted level reviewed
medium | recommendation | fix risk moderate | autofix none | requires: mobileApp | confirm: App is migrating its targetSdk across one or more releases
Intent: The target-API page links per-version behaviour change lists to read when migrating.
Checks:
  - Confirm the team reviewed the behavior-changes page for each skipped level and tested core flows.
Mode: manual. Look in: none in source; the migration record and test results are team artifacts
FAIL when:
  - No record that behavior changes were reviewed for a skipped level
  - Core flows not tested after the migration
PASS/ACCEPT when:
  - Review of each skipped level is recorded with test results
  - No code uses the APIs affected by the behavior changes (source false-positive indicator)
Human evidence needed: Team migration record: the behavior-changes pages reviewed for each skipped level, the review date, and the core-flow test results. The behavior-changes pages were not read for this audit.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-007`

## GPL-TGT-008 Android 17 location button adoption planned
low | recommendation | fix risk moderate | autofix none | requires: mobileApp | confirm: App requests location
Intent: Permissions policy states that from January 27, 2027 apps targeting API 37 or higher must use the location button for one-time or infrequent location requests.
Checks:
  - Find location requests and classify frequency; plan adoption before targeting API 37.
Mode: ai-assisted. Look in: ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION in manifests | requestLocationUpdates, FusedLocationProviderClient, LocationManager, Geolocator, CLLocationManager | targetSdk in build.gradle
FAIL when:
  - One-time location request with no location button plan before targeting API 37
PASS/ACCEPT when:
  - One-time requests use the location button when the app targets 37 or higher, or the app targets below 37
  - Apps with continuous location needs (source false-positive indicator)
  - Apps targeting below API 37
Exceptions:
  - Apps targeting below 37.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-TGT-008`
