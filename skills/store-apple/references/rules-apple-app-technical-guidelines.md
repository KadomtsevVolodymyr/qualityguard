# apple-app-technical-guidelines: rule instructions

Generated from the rule registry. Do not edit by hand.

## APL-TEC-001 Only public APIs used for their intended purpose
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.5.1 requires public APIs and intended use.
Checks:
  - Look for private selectors, dlsym on private symbols and non-public frameworks.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.mm | **/*.h | **/*.c | **/*.cpp | ios/Runner/*.m | ios/**/*.podspec | Package.swift
FAIL when:
  - Selector or symbol not in public headers.
  - Linking to PrivateFrameworks.
PASS/ACCEPT when:
  - Only public APIs and public frameworks found.
  - Public selectors resolved through NSSelectorFromString when the selector is documented.
  - Public framework symbols loaded with dlsym under a documented public name.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-001`

## APL-TEC-002 No downloaded code that changes app functionality
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: Any remote code update tool in use is reviewed by a human against section 2.5.2
Intent: 2.5.2 forbids downloading or executing code that changes app functionality.
Checks:
  - Find remote script execution, dynamic code loading and over-the-air code push; flag for human review.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.dart | **/*.js | **/*.ts | **/*.kt | pubspec.yaml | **/*eval* | **/*dlopen* | **/*remote*config*
FAIL when:
  - dlopen of fetched binaries.
  - Fetched JavaScript or Dart code evaluated to add or change features.
PASS/ACCEPT when:
  - No downloaded code runs, or downloads change content only.
  - Remote config values that change content or flags only.
  - Content fetched and rendered as data.
Exceptions:
  - Educational coding apps with viewable and editable source; interpreted code permitted by Apple elsewhere.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-002`

## APL-TEC-003 Background modes match intended purposes
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.5.4 limits background services to intended purposes like audio, location, VoIP and task completion.
Checks:
  - Compare declared UIBackgroundModes with actual use.
Mode: ai-assisted. Look in: ios/Runner/Info.plist | **/*.swift | **/*.m | **/*.dart | **/*background* | **/*audio* | **/*location* | **/*bluetooth*
FAIL when:
  - Background mode declared with no code path using it.
  - Background mode used to keep the app running for a purpose the user does not see.
PASS/ACCEPT when:
  - Every declared background mode is used by a visible feature.
  - Audio mode for playback the user started.
  - Location mode for a navigation feature.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-003`

## APL-TEC-004 Fully functional on IPv6-only networks
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.5.5 requires IPv6-only network compatibility.
Checks:
  - Search for hardcoded IPv4 literals and AF_INET-only sockets; test on an IPv6 NAT64 network.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*.plist | **/*socket* | **/*http* | **/*api*
FAIL when:
  - Hard-coded IPv4 endpoint with no hostname.
  - Raw IPv4 socket use.
PASS/ACCEPT when:
  - All networking uses hostnames and system networking APIs.
  - Hostnames resolved by the system resolver.
  - Loopback addresses used only in debug tests.
Runtime check: Test the main flows on an IPv6-only network with NAT64 and confirm they succeed.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-004`

## APL-TEC-005 Recording of user activity needs consent and an indicator
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.5.14 requires explicit consent and a clear indicator for recording camera, microphone, screen or input.
Checks:
  - Find session-replay, screen recording and key capture, and verify consent and indicator.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | pubspec.yaml | ios/Podfile.lock | **/*replay* | **/*record* | **/*ReplayKit* | **/*session*
FAIL when:
  - Session replay or input recording without consent.
  - Recording with no visible indicator.
PASS/ACCEPT when:
  - Recording gated by consent and shows an indicator.
  - Recording of the user's own screen only at the user's explicit request, with an indicator.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-005`

## APL-TEC-006 Display ads limited to the main binary
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, adsSdk
Intent: 2.5.18 puts display ads in the main binary only, not extensions, widgets or notifications.
Checks:
  - Check extension targets for ad SDK linkage.
Mode: ai-assisted. Look in: pubspec.yaml | ios/Podfile | ios/Podfile.lock | Package.resolved | **/*ad* | **/*banner* | **/*interstitial*
FAIL when:
  - Ad SDK or ad creative loaded from a downloaded framework or remote bundle.
PASS/ACCEPT when:
  - Ad code linked into the main binary, with no downloaded ad code.
  - Ad SDK linked statically into the app binary.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-006`

## APL-TEC-007 No hidden, dormant or undocumented features
high | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.5.19 forbids hidden or undocumented features and obfuscating them.
Checks:
  - Search for server-flag-gated features not described to reviewers and review-detection logic.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*debug* | **/*hidden* | **/*secret* | **/*flag* | **/*feature* | **/*easter*
FAIL when:
  - Release-reachable debug or developer screen.
  - Flag that enables undocumented functionality.
PASS/ACCEPT when:
  - No reachable hidden functionality, or it is documented.
  - Debug menu compiled out of release builds.
  - Feature flags for staged rollout of documented features.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-007`

## APL-TEC-008 Facial authentication uses LocalAuthentication where possible
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication
Intent: 2.5.13 requires LocalAuthentication where possible and an alternate method for users under 13.
Checks:
  - Locate face-based login and check API and alternative.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*face* | **/*biometric* | **/*auth* | pubspec.yaml | ios/Podfile.lock
FAIL when:
  - Custom face matching for login with LocalAuthentication unused.
PASS/ACCEPT when:
  - Biometric login uses LocalAuthentication.
  - LAContext evaluatePolicy for Face ID or Touch ID.
  - Face detection for non-authentication features.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-008`

## APL-TEC-009 Power use efficient with no unrelated background work
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 2.4.2 prohibits battery drain, excess heat and unrelated background processes such as crypto mining.
Checks:
  - Search for mining code and unbounded background loops.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*timer* | **/*poll* | **/*wakelock* | **/*background* | **/*location* | **/*mining*
FAIL when:
  - Unbounded polling or wakelock with no feature need.
  - Background computation unrelated to a feature.
PASS/ACCEPT when:
  - Timers and background work are bounded and tied to features.
  - Polling that stops when the screen is left.
  - Background task for a feature the user enabled.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-009`

## APL-TEC-010 App is more than a repackaged website
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, webViewContent
Intent: 4.2 requires apps to offer more than a repackaged website and 4.2.2 limits marketing, link collections and clippings.
Checks:
  - Assess how much functionality is native versus a single WebView.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*webview* | **/*WKWebView* | **/*WebView* | pubspec.yaml | lib/main.dart
FAIL when:
  - Entire app is one web view with no native features.
PASS/ACCEPT when:
  - Native UI and features carry the core function.
  - Native app whose content is partly loaded in a web view.
  - App with native features beyond the web view.
Exceptions:
  - Catalog apps.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-010`

## APL-TEC-011 Large resource download on launch disclosed
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 4.2.3(ii) requires disclosure and prompt before downloading large resources on launch.
Checks:
  - Detect on-launch downloads and a prompt.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*download* | **/*asset* | **/*resource* | **/*ODR* | ios/Runner/Info.plist
FAIL when:
  - Large resource download at launch with no disclosure or size shown.
PASS/ACCEPT when:
  - No large launch download, or it is disclosed and user-approved.
  - Small configuration fetch at launch.
  - Large download started only after the user agrees, with its size shown.
Runtime check: On a fresh install, watch the first launch for downloads and confirm any large download is disclosed first.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-011`

## APL-TEC-012 One app per bundle, no multiple bundle IDs of the same app
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 4.3(a) forbids multiple bundle IDs of the same app, such as one per city.
Checks:
  - Compare sibling projects for near-identical code with different IDs.
Mode: ai-assisted. Look in: *.xcodeproj/project.pbxproj | ios/Runner.xcodeproj/project.pbxproj | **/*.xcconfig | **/flavors/** | fastlane/Fastfile | codemagic.yaml | pubspec.yaml
FAIL when:
  - Two or more store-submitted bundle IDs delivering the same app content.
PASS/ACCEPT when:
  - One store-submitted bundle ID per app.
  - Single production bundle ID plus internal non-store flavors.
  - Distinct apps with different functions and separate bundle IDs.
Human evidence needed: App Store Connect app list for the developer account: a human confirms no duplicate app records deliver the same app. Screenshot of the app list with the check date.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-012`

## APL-TEC-013 Keyboard extensions function without full access
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: 4.4.1 requires keyboards to work without network or full access, provide next-keyboard control and only collect data to improve the keyboard.
Checks:
  - Inspect RequestsOpenAccess and next-keyboard control; test without full access.
Mode: ai-assisted. Look in: **/*Keyboard*/Info.plist | **/*Keyboard*/*.swift | **/*.appex/Info.plist | **/*keyboard*
FAIL when:
  - Full access required for core typing.
  - Keyboard unusable when full access is off with no explanation.
PASS/ACCEPT when:
  - Keyboard works without full access, or full access is requested only for an optional feature.
  - Extension without full access that works offline.
  - Full access requested only for an optional cloud feature with a usable fallback.
Runtime check: Turn off Allow Full Access for the keyboard and confirm basic typing still works.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-013`

## APL-TEC-014 Push notifications not required and promotions are opt-in
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, pushNotifications
Intent: 4.5.4 states push cannot be required, cannot carry sensitive information and promotional pushes need explicit opt-in with opt-out.
Checks:
  - Check for blockers on denying push and for promotional topics defaulted on.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*push* | **/*notification* | **/*fcm* | **/*marketing* | **/*promo*
FAIL when:
  - Push permission required to use the app.
  - Promotional push sent to users who did not opt in.
PASS/ACCEPT when:
  - Push optional, promotions opt-in only.
  - Transactional push (order status) the user asked for.
  - Promotional push with an explicit opt-in toggle.
Runtime check: Deny push permission and confirm the app is usable and no marketing push is registered.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-014`

## APL-TEC-015 Equivalent privacy-preserving login offered with third-party login
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, socialLogin
Intent: 4.8 requires an equivalent login service limiting data to name and email, allowing private email and not tracking interactions for advertising, unless an exemption applies.
Checks:
  - Find third-party sign-in options and check for an equivalent option such as Sign in with Apple.
  - Exemption eligibility, e.g. education or enterprise apps, is a manual judgment.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*sign_in* | **/*login* | **/*auth* | pubspec.yaml | ios/Podfile.lock
FAIL when:
  - Third-party login offered with no equivalent privacy-preserving option.
PASS/ACCEPT when:
  - An equivalent option is offered alongside each third-party login.
  - Sign in with Apple offered alongside a third-party login.
  - Email login offered alongside third-party logins.
Exceptions:
  - Own-account-only login, enterprise or education apps with existing accounts, citizen ID, specific third-party clients.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-015`

## APL-TEC-016 User-generated content has filter, report, block and contact
high | mandatory | fix risk moderate | autofix none | requires: mobileApp, userGeneratedContent
Intent: 1.2 requires a filtering method, reporting with timely response, blocking abusive users and published contact information.
Checks:
  - Find each mechanism in the UI. Moderation response times are operational facts and are manual.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | **/*report* | **/*block* | **/*filter* | **/*moderat* | **/*ugc* | **/*comment* | **/*post*
FAIL when:
  - UGC surface with no report or no block control.
  - No contact method for users to reach the developer about content.
PASS/ACCEPT when:
  - Each UGC surface has filter, report, block and contact controls.
  - Moderation handled by a backend service with a reachable report action in the app.
Runtime check: On a UGC item from another user, confirm report and block are reachable and that a blocked user's content is hidden.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-016`

## APL-TEC-017 Real-money gaming is licensed, geo-restricted and free
critical | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.3.4 requires licenses where used, geo-restriction and a free app.
Checks:
  - Verify license evidence and geofencing. Licensing is account and legal fact.
Mode: manual. Look in: No reliable source signal; licensing and geography are decided by a human. Triage: gambling or wagering terms in code, geo-gating code, licence strings.
FAIL when:
  - Real-money gaming served in an unlicensed or unrestricted location.
PASS/ACCEPT when:
  - Licence references recorded for each served location, with geo-restriction in place.
  - Real-money gaming operated under valid licences with geo-restriction and no paid download.
Human evidence needed: A licence register per jurisdiction (licence number, issuer, expiry) and a geo-restriction test record signed by a human. Legal determination only.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-017`

## APL-TEC-018 VPN apps use NEVPNManager and disclose data practices
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.4 requires NEVPNManager, organization enrollment, an on-screen data declaration and no data sale or disclosure.
Checks:
  - Check API use and disclosure screen; enrollment type is account state.
Mode: ai-assisted. Look in: **/*.swift | **/*.m | **/*.dart | **/*.kt | **/*.entitlements | **/*PacketTunnel* | **/*NetworkExtension* | pubspec.yaml
FAIL when:
  - VPN configuration bypasses NEVPNManager.
  - Traffic or data handling not disclosed in the policy.
PASS/ACCEPT when:
  - NEVPNManager configuration in use and data handling disclosed.
  - Non-VPN app with no network extension.
Human evidence needed: A human confirms the privacy policy's VPN data handling section matches the extension's behavior.
Exceptions:
  - Approved parental control and security providers.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-018`

## APL-TEC-019 Review prompts use the provided API and no forced reviews
low | mandatory | fix risk moderate | autofix none | requires: mobileApp
Intent: 5.6.1 disallows custom review prompts and 3.2.2(x) forbids forcing ratings or reviews to access functionality.
Checks:
  - Search for custom rating dialogs and gating on rating.
Mode: ai-assisted. Look in: **/*.swift | **/*.dart | **/*.kt | pubspec.yaml | **/*review* | **/*rate* | **/*rating*
FAIL when:
  - Custom forced rating gate.
  - Reward given for a positive rating.
  - Repeated prompt after the user declines.
PASS/ACCEPT when:
  - System review API used, not forced, not repeated aggressively.
  - Prompt through the system review API at a sensible moment.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-019`

## APL-TEC-021 Regulated services submitted by a qualifying legal entity
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App provides a highly regulated service (for example banking, healthcare, or legal services)
Intent: 5.1.1(ix) requires highly regulated services such as banking and gambling to be submitted by a legal entity.
Checks:
  - Verify the seller type. Developer-account state cannot be inferred from code.
Mode: manual. Look in: No source evidence; the legal entity and licences are a human determination. Triage: regulated-service feature names (banking, loan, insurance, medical, legal) in code and strings.
FAIL when:
  - Regulated service submitted by an entity without the licence.
PASS/ACCEPT when:
  - Developer of record is the licensed entity, with licence references recorded.
  - Service run by a licensed entity that is the developer of record.
Human evidence needed: A human-signed record of the developer-of-record legal entity and the licence or registration (number, issuer, expiry). Not checked by source code.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain APL-TEC-021`
