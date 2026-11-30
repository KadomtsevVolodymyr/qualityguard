# apple-sdk-upload-requirements: rule instructions

Generated from the rule registry. Do not edit by hand.

## APL-BLD-001 Built with Xcode 26 or later and the 26-series SDK
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Upcoming Requirements (April 28, 2026) states uploads must use Xcode 26 or later with an iOS 26 / iPadOS 26 / tvOS 26 / visionOS 26 / watchOS 26 SDK.
Checks:
  - Read the CI toolchain version and SDK from project settings or build logs.
Mode: ai-assisted. Look in: ios/**/project.pbxproj | *.xcodeproj/project.pbxproj | Podfile | codemagic.yaml | bitrise.yml | .github/workflows/*.yml | fastlane/Fastfile | ios/Podfile | .xcode-version
FAIL when:
  - CI or local release configuration pins an Xcode below 26.
  - Built bundle reports DTXcode or DTSDKName from a pre-26 SDK.
PASS/ACCEPT when:
  - Pinned Xcode is 26 or later and the built bundle reports a 26-series SDK.
  - A pipeline pinned to a newer Xcode whose build output reports a 26-series SDK.
Runtime check: Inspect the Info.plist of the most recent release archive: plutil -extract DTXcode raw and plutil -extract DTSDKName raw.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-001`

## APL-BLD-002 Deployment target iOS 13 or later for uploads
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Upcoming Requirements (September 9, 2026) says iOS and iPadOS apps uploaded must target iOS 13 or later.
Checks:
  - Read the iOS deployment target from project.pbxproj (IPHONEOS_DEPLOYMENT_TARGET), Podfile (platform :ios), and Flutter ios/Flutter/AppFrameworkInfo.plist (MinimumOSVersion).
  - Confirm the effective minimum for uploads is iOS 13 or later across the app target and all embedded frameworks.
Mode: ai-assisted. Look in: ios/**/project.pbxproj | *.xcodeproj/project.pbxproj | ios/Podfile | Podfile | ios/Flutter/AppFrameworkInfo.plist | Package.swift | *.podspec
FAIL when:
  - Any uploaded target declares IPHONEOS_DEPLOYMENT_TARGET below 13.
  - Podfile or AppFrameworkInfo.plist sets a minimum below 13.
PASS/ACCEPT when:
  - Every target and the Podfile resolve to iOS 13 or later.
  - A higher deployment target declared consistently across targets.
  - Deployment target supplied through an xcconfig file that the project includes.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-002`

## APL-BLD-003 Age rating questions answered for the updated rating system
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: Upcoming Requirements (January 31, 2026) says developers were to answer the updated age rating questions to avoid submission interruption.
Checks:
  - Confirm the answers in App Store Connect.
Mode: manual. Look in: No source evidence; the answers live in App Store Connect.
FAIL when:
  - Questionnaire still on the pre-update answers, or answers contradict features found in the code.
PASS/ACCEPT when:
  - Questionnaire answered in the updated system and consistent with code features.
  - Questionnaire answered in the updated rating system for the current version.
Human evidence needed: App Store Connect, the app's Age Rating questionnaire: screenshot of the completed answers and the resulting rating, plus the answering person and date. Never automate App Store Connect; a human completes this by hand.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-003`

## APL-BLD-004 DSA trader status provided for EU distribution
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App is distributed on the App Store in the European Union
Intent: Upcoming Requirements (February 17, 2025) says apps without trader status are removed from the EU App Store until provided and verified.
Checks:
  - Confirm trader status in account settings; this is account state not visible from code.
Mode: manual. Look in: No source evidence; trader status is entered in the Apple developer account.
FAIL when:
  - EU distribution is enabled without trader status provided.
  - Trader status belongs to a different legal entity than the publisher.
PASS/ACCEPT when:
  - Trader status shown as provided for the publishing account and matching the release plan.
  - Trader status provided for the account that publishes the app in the EU.
Human evidence needed: App Store Connect account settings for trader status: screenshot of the provided status (no personal data beyond what the form shows) and the date checked. Performed by a human only.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-004`

## APL-BLD-005 On-device receipt validation supports SHA-256 or uses StoreKit transaction APIs
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Upcoming Requirements (January 24, 2025) says receipt validation must support SHA-256 or use AppTransaction and Transaction APIs.
Checks:
  - Inspect custom receipt verification code for SHA-1 only assumptions.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.dart | **/*.kt | **/*Receipt* | pubspec.yaml | ios/Podfile.lock
FAIL when:
  - Custom receipt verification that relies on a signing algorithm not supported by the current chain.
  - Receipt parsing with no signature check.
PASS/ACCEPT when:
  - StoreKit 2 transaction verification in use, or receipt verification whose algorithms are documented as supported.
  - Verification through StoreKit 2 signed transactions.
  - A maintained third-party IAP library that performs the verification.
Exceptions:
  - Server-side validation only.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-005`

## APL-BLD-006 APNs trust store includes the USERTrust RSA root
low | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Upcoming Requirements (February 24, 2025) says apps that pin trust must include the SHA-2 Root: USERTrust RSA Certification Authority.
Checks:
  - Only applies to code that pins APNs trust, typically provider servers; inspect trust store.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.dart | **/*.kt | **/*.pem | **/*.cer | **/*.der | **/*ssl*pin* | **/*apns*
FAIL when:
  - Pinned or custom trust set that omits the USERTrust RSA root while APNs traffic is sent.
PASS/ACCEPT when:
  - No custom trust handling, or a trust set that includes the USERTrust RSA root.
  - No pinning and no custom APNs client.
  - System trust store used without overrides.
Exceptions:
  - Apps using APNs without pinning.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-006`

## APL-BLD-007 Game Center entitlement and configuration present
low | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Upcoming Requirements (August 16, 2023) requires the Game Center entitlement and configuration in App Store Connect.
Checks:
  - Check the entitlement file; confirm configuration manually.
Mode: ai-assisted. Look in: ios/**/*.entitlements | ios/Runner/Info.plist | **/*.swift | **/*.m | pubspec.yaml
FAIL when:
  - GameKit calls present and the game-center entitlement is missing.
PASS/ACCEPT when:
  - GameKit used with the entitlement present, or GameKit absent.
  - Game Center features reached only through a third-party SDK that declares its own entitlement needs.
Human evidence needed: App Store Connect Game Center configuration for the app: screenshot showing Game Center is enabled for the app record. A human checks this; automation is not allowed on Apple sites.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-007`

## APL-BLD-008 macOS app bundle free of quarantine attribute
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Upcoming Requirements (February 18, 2025) says macOS apps must not include com.apple.quarantine to upload.
Checks:
  - Run xattr over the bundle.
Mode: ai-assisted. Look in: **/*.sh | **/*.rb | Makefile | .github/workflows/*.yml | scripts/** | macos/**/*.swift | macos/Runner/*.entitlements
FAIL when:
  - Build or install scripts write com.apple.quarantine into the app bundle.
  - Runtime download of executable code into the bundle without signing.
PASS/ACCEPT when:
  - No script touches the quarantine attribute, and the bundle carries no quarantine xattr.
  - Quarantine attribute set only by the system on a user download, not by the app or its installer.
Runtime check: xattr -l on the built macOS .app bundle shows no com.apple.quarantine attribute.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-BLD-008`
