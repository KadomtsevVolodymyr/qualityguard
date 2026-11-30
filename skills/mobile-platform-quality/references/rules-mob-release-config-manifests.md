# mob-release-config-manifests: rule instructions

Generated from the rule registry. Do not edit by hand.

## MOB-REL-001 Debug flags disabled in release
high | conditional | fix risk high | autofix none | requires: mobileApp
Intent: Avoid shipping debuggable builds.
Checks:
  - Check android:debuggable and debug-only logging are off in release.
Mode: ai-assisted. Look in: android/app/build.gradle(.kts) buildTypes release block and AndroidManifest.xml (android:debuggable) | iOS project build settings (DEBUG, GCC_PREPROCESSOR_DEFINITIONS, Release configuration) and Info.plist | Flutter kDebugMode, RN __DEV__, BuildConfig.DEBUG, print/NSLog/Log.d calls and debug-only menus or endpoints
FAIL when:
  - android:debuggable="true" applied to the release build type
  - Release configuration points to a debug or staging backend with test credentials
  - Token or personal data logged unguarded in release code
PASS/ACCEPT when:
  - Release build is non-debuggable and debug features are compiled out or guarded
  - Logging in release limited to non-sensitive events
  - Debug logging guarded by BuildConfig.DEBUG, kDebugMode or __DEV__
  - Separate internal-test flavor that is not published to stores
Exceptions:
  - Internal test distributions.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-001`

## MOB-REL-002 Cleartext traffic disallowed
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Enforce encryption.
Checks:
  - Check usesCleartextTraffic is false and ATS exceptions are minimal.
Mode: ai-assisted. Look in: android/app/src/main/AndroidManifest.xml (android:usesCleartextTraffic) and res/xml/network_security_config.xml (cleartextTrafficPermitted, domain-config) | iOS Info.plist NSAppTransportSecurity (NSAllowsArbitraryLoads, NSExceptionDomains, NSAllowsLocalNetworking) | Base URL and environment config (http:// strings in release flavor, config files, .env.production)
FAIL when:
  - usesCleartextTraffic="true" or cleartextTrafficPermitted for a production domain
  - NSAllowsArbitraryLoads true in the release Info.plist
  - Production base URL uses http://
PASS/ACCEPT when:
  - Production traffic is HTTPS only
  - Cleartext permitted only in debug network config
  - Cleartext allowed only for localhost or emulator hosts in a debug-only network security config
  - ATS exception for one legacy host with a documented reason
Exceptions:
  - Local dev flavors.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-002`

## MOB-REL-003 Backup flag intentional
medium | recommendation | fix risk low | autofix none | requires: mobileApp
Intent: Avoid leaking data via backup.
Checks:
  - Check allowBackup and data extraction rules are set deliberately.
  - Check backup rules exclude tokens and device-specific data, and that restored installs do not reuse device-bound secrets or stale state.
Mode: ai-assisted. Look in: AndroidManifest.xml android:allowBackup, android:fullBackupContent, android:dataExtractionRules and the referenced XML rule files | iOS file storage code (isExcludedFromBackup, applicationSupportDirectory, Documents folder writes), Flutter path_provider usage and sensitive stores (token, secure, database files)
FAIL when:
  - allowBackup left at default true with tokens or personal data in shared preferences or databases
  - Sensitive files written to backed-up directories without exclusion
PASS/ACCEPT when:
  - Backup disabled or rules exclude sensitive paths
  - Secrets only in Keychain or Keystore
  - allowBackup false for an app with no sensitive local data
  - Backup rules that exclude every sensitive path
  - Sensitive data kept in the Keychain or Keystore, which is not in plain backup
Exceptions:
  - Apps with no sensitive local data.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-003`

## MOB-REL-004 Exported components restricted
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Prevent unintended access.
Checks:
  - Check exported attributes are explicit and protected by permissions.
Mode: ai-assisted. Look in: Merged AndroidManifest.xml (activity, service, receiver, provider entries with android:exported and intent-filter children) | Provider code (ContentProvider subclasses), receivers that handle sensitive broadcasts
FAIL when:
  - exported="true" on a component that performs sensitive actions with no permission
  - ContentProvider exported with no read or write permission
  - Intent-filter without an explicit exported attribute
PASS/ACCEPT when:
  - Only necessary components exported
  - Exported components protected by signature or dangerous permission checks
  - Launcher activity
  - Components exported for a documented partner integration with permission protection
  - Components not exported by default
Exceptions:
  - Launcher activity.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-004`

## MOB-REL-005 Release signing configured safely
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Protect release integrity.
Checks:
  - Check signing keys are not committed and release config uses managed secrets.
Mode: ai-assisted. Look in: Signing files (*.jks, *.keystore, key.properties, *.p12, *.mobileprovision, *.cer, *.p8) | Signing config in build.gradle(.kts) (signingConfigs, storePassword, keyPassword, keyAlias), ios signing settings and Fastlane match configuration | .gitignore entries for signing material and CI secret usage
FAIL when:
  - Release keystore or key.properties committed with passwords
  - Plaintext storePassword or keyPassword in build.gradle
  - Provisioning profile or p12 committed to the repository
PASS/ACCEPT when:
  - Signing secrets read from environment or CI secrets
  - Signing material gitignored and not present in history
  - Debug keystore that ships with the template and is used only for debug builds
  - Encrypted signing repository (Fastlane match) with credentials provided at build time
Exceptions:
  - Debug keystore.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-005`

## MOB-REL-006 Version code and build number bumped
medium | recommendation | fix risk low | autofix none | requires: mobileApp
Intent: Prevent upload rejections.
Checks:
  - Check release version increments monotonically.
Mode: ai-assisted. Look in: Version declarations (pubspec.yaml version: x.y.z+build, android versionCode and versionName in build.gradle(.kts), CFBundleVersion and CFBundleShortVersionString in Info.plist or project.pbxproj, package.json version, app.json buildNumber) | Release automation (Fastfile, codemagic.yaml, bitrise.yml, GitHub workflows with build number logic)
FAIL when:
  - Build number equals or is lower than the last uploaded build
  - Build number hardcoded with no increment step before a release
PASS/ACCEPT when:
  - Build number higher than the last uploaded build
  - Pipeline sets the build number on every release
  - Build number generated by CI from a monotonic source (run number, commit count)
  - Pre-release branch builds that are not uploaded to a store
Exceptions:
  - Pre-release branches.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-006`

## MOB-REL-007 Minification and shrinking enabled
low | recommendation | fix risk trivial | autofix none | requires: mobileApp
Intent: Reduce size and exposure.
Checks:
  - Check R8 or equivalent is enabled for release.
Mode: ai-assisted. Look in: android/app/build.gradle(.kts) release buildType (isMinifyEnabled, minifyEnabled, isShrinkResources, shrinkResources, proguardFiles, proguard-rules.pro) | React Native android/gradle.properties (enableProguardInReleaseBuilds) and Flutter android build config
FAIL when:
  - isMinifyEnabled false in the release buildType with no reason
  - shrinkResources left false in release
PASS/ACCEPT when:
  - Minify and shrink enabled for release
  - Keep rules limited to documented reflection needs
  - Shrinking disabled for a library that documents it must be kept, with keep rules
  - Equivalent setting enabled through a framework build flag
Exceptions:
  - Libraries needing disabled shrink.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-007`

## MOB-REL-008 Crash reporting configured with symbols
medium | recommendation | fix risk low | autofix none | requires: mobileApp
Intent: Make crashes actionable.
Checks:
  - Check crash reporter uploads dSYM or mapping files.
Mode: ai-assisted. Look in: Crash reporter setup (identifiers: Crashlytics, FirebaseCrashlytics, Sentry, sentry-android, Bugsnag, Datadog, crashlytics.recordError, FlutterError.onError, PlatformDispatcher.onError) | Symbol upload configuration (Gradle mapping upload tasks or plugins, Run Script build phases for dSYM upload, Fastlane lanes, CI steps that upload mapping.txt, dSYM, debug symbols)
FAIL when:
  - Crash reporter present in release but no mapping or dSYM upload step
  - Release pipeline builds without any symbol upload
PASS/ACCEPT when:
  - Symbol upload configured for each release build
  - Crash reporter initialized in release with symbol upload in CI
  - Crash reporter that uploads symbols automatically through its Gradle or Xcode plugin
  - No crash reporting, with the exception documented in the rule
Human evidence needed: Crash dashboard for the latest release build showing symbolicated stack traces.
Exceptions:
  - Privacy-restricted apps without crash reporting.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-008`

## MOB-REL-009 Target SDK meets store requirements
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: The app is distributed through Google Play or the Apple App Store (not enterprise, sideload or internal-only distribution)
Intent: Stay publishable.
Checks:
  - Check targetSdk and minimum Xcode meet current store requirements.
Mode: ai-assisted. Look in: Android: compileSdk, targetSdk, minSdk in build.gradle(.kts) and gradle.properties | iOS: IPHONE_DEPLOYMENT_TARGET, MinimumOSVersion and Xcode version in project.pbxproj, CI config (codemagic.yaml, bitrise.yml, .github/workflows, Fastfile)
FAIL when:
  - targetSdk below the minimum in the current store requirement
  - Build uses an Xcode version the store no longer accepts
PASS/ACCEPT when:
  - targetSdk and Xcode version meet the requirement supplied by the team
  - Version set in CI and matched to the release build
  - Pre-release or internal test build not submitted to a store
  - Version set through a shared Gradle or Xcode configuration file that the build reads
Human evidence needed: Current minimum target API level and Xcode version from the Google Play Console or App Store Connect requirements shown to the team at review time.
Exceptions:
  - Enterprise sideloaded builds.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-009`

## MOB-REL-010 Privacy manifest and data safety declared
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Meet store privacy rules.
Checks:
  - Check iOS privacy manifest and Play data safety match SDK usage.
Mode: ai-assisted. Look in: iOS: PrivacyInfo.xcprivacy in the app target, Podfile.lock and Package.resolved (SDK list), code using required-reason APIs (UserDefaults, file timestamps, system boot time, disk space, active keyboards) | Android: dependency list (build.gradle, pubspec.lock, package.json lockfile) and SDKs that collect data, plus any data safety notes in the repository
FAIL when:
  - Required-reason API used with no declaration in the privacy manifest
  - SDK collecting data with no matching declaration
  - No privacy manifest in an app whose dependencies require one
PASS/ACCEPT when:
  - Privacy manifest lists the data types and API reasons that the code uses
  - Data safety answers reviewed against SDK list
  - App that collects no data and uses no listed APIs, with a documented empty manifest
  - SDK privacy manifest that covers the data and API use
  - Flutter or React Native app whose own native code uses no required-reason API and whose plugins ship their own privacy manifests
Human evidence needed: Data safety form content from Google Play Console and privacy answers from App Store Connect, exported or copied by the team for comparison with the repository.
Exceptions:
  - Apps collecting no data and using no listed APIs.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-010`

## MOB-REL-011 App icons and launch assets complete
low | recommendation | fix risk trivial | autofix none | requires: mobileApp
Intent: Avoid review rejection.
Checks:
  - Check required icon sizes and adaptive icons exist.
Mode: ai-assisted. Look in: iOS: Assets.xcassets/AppIcon.appiconset (Contents.json with a 1024x1024 marketing icon), LaunchScreen.storyboard or launch image asset | Android: res/mipmap-*, mipmap-anydpi-v26/ic_launcher.xml (adaptive icon with foreground and background), res/drawable launch or splash resources, values/themes.xml splash theme | Flutter flutter_launcher_icons and flutter_native_splash configuration in pubspec.yaml; React Native or Expo app.json icon and splash fields
FAIL when:
  - 1024x1024 iOS marketing icon missing from AppIcon set
  - Android adaptive icon missing foreground or background layer
  - No launch screen resource on either platform
PASS/ACCEPT when:
  - Required icon sizes and marketing icon present
  - Adaptive icon and splash resources present or generated from config
  - Icons generated at build time by a documented tool (flutter_launcher_icons, expo prebuild, Fastlane)
  - Launch screen provided by a platform default that the team has confirmed
Exceptions:
  - Generated at build time.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-REL-011`
