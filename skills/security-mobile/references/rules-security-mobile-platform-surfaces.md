# security-mobile-platform-surfaces: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-MOB-001 Deep link parameters treated as untrusted
high | conditional | fix risk moderate | autofix none | requires: deepLinks | confirm: App handles deep links that reach account or payment features
Intent: Deep links can be triggered by any app or web page and must not perform sensitive actions blindly.
Checks:
  - Review link handlers for authentication assumptions and parameter validation
  - Check actions like payments or settings changes reachable by link
Mode: ai-assisted. Look in: Android intent-filter with android:autoVerify and android:scheme in AndroidManifest.xml | iOS associated domains entitlement and onOpenURL, application(_:open:options:), continueUserActivity handlers | Flutter uni_links, app_links, go_router deep link routes; React Native Linking.addEventListener; Navigation deep link config
FAIL when:
  - Link opens a payment or account-change action directly from parameters
  - Link parameter used as a URL or file path without validation
  - Private screen reachable by link with no auth guard
PASS/ACCEPT when:
  - Auth guard on each private route
  - Parameters validated against a schema or allowlist
  - Sensitive actions require in-app confirmation
  - Deep link that opens a public marketing or content screen with no private data
  - Sensitive action that requires an in-app confirmation screen and existing auth
Exceptions:
  - Marketing links to public screens
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-001`

## SEC-MOB-002 Prefer verified app links over custom URL schemes
medium | recommendation | fix risk moderate | autofix none | requires: deepLinks | confirm: Custom schemes are not required by a third-party SDK that mandates them
Intent: Custom schemes can be claimed by other apps; verified HTTPS links bind to the domain owner.
Checks:
  - Check use of assetlinks and apple-app-site-association
  - Flag custom schemes carrying tokens
Mode: ai-assisted. Look in: AndroidManifest.xml intent-filter with custom android:scheme and no autoVerify | Info.plist CFBundleURLTypes entries with custom schemes | Auth callback handlers: OAuth redirect_uri, login callback, reset password links with tokens in the query string
FAIL when:
  - Access or refresh token passed in a custom scheme URL
  - OAuth callback over custom scheme with no PKCE or state validation
PASS/ACCEPT when:
  - Auth callbacks use verified App Links or Universal Links
  - Custom scheme carries no credentials and is used for navigation only
  - Custom scheme used only for non-sensitive navigation
  - Custom scheme OAuth redirect protected by PKCE and state
Exceptions:
  - Legacy flows protected by PKCE
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-002`

## SEC-MOB-003 WebView content restricted
high | conditional | fix risk moderate | autofix none | requires: webViewContent | confirm: WebView content is first-party bundled content only
Intent: WebViews with arbitrary URLs and JS bridges expose app capabilities to web content.
Checks:
  - Check loaded origins are allowlisted and JavaScript enabled only when required
  - Verify file access and universal access are disabled
Mode: ai-assisted. Look in: Android WebView: WebView, setJavaScriptEnabled, setAllowFileAccess, setAllowUniversalAccessFromFileURLs, setAllowFileAccessFromFileURLs, loadUrl | iOS WKWebView: WKWebView, WKWebViewConfiguration, decidePolicyFor navigationAction, loadHTMLString, loadFileURL | Flutter webview_flutter, InAppWebView, React Native react-native-webview with source uri and originWhitelist
FAIL when:
  - loadUrl with a URL from an intent extra or server response and no allowlist
  - setAllowUniversalAccessFromFileURLs(true) or setAllowFileAccess(true) on a remote-content WebView
  - JavaScript enabled with no origin check on arbitrary content
PASS/ACCEPT when:
  - Navigation restricted to allowlisted hosts
  - File and universal access flags disabled
  - WebView loading only bundled app assets
  - Navigation delegate that cancels requests outside an allowlist
Exceptions:
  - WebViews showing only app-bundled content
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-003`

## SEC-MOB-004 JavaScript bridges expose minimal API
high | conditional | fix risk moderate | autofix none | requires: webViewContent | confirm: WebView loads remote pages that can reach the bridge
Intent: Exposed native methods are callable by any script in the WebView.
Checks:
  - Review addJavascriptInterface and message handlers
  - Check origin checks before executing bridge actions
Mode: ai-assisted. Look in: Android: addJavascriptInterface, @JavascriptInterface annotated methods, WebMessageListener | iOS: WKScriptMessageHandler add(_:name:), userContentController didReceive message | Flutter: addJavaScriptHandler, javascriptChannels; React Native: onMessage, injectedJavaScript
FAIL when:
  - addJavascriptInterface on a WebView that loads remote or user-supplied URLs
  - Generic bridge method that executes commands, reads files, or returns tokens
  - Handler with no origin verification
PASS/ACCEPT when:
  - Bridge methods are narrow named actions with typed arguments
  - Origin verified before every handled message
  - Bridge exposing one narrow method that takes a validated enum
  - Origin-checked handler serving only first-party pages
Exceptions:
  - Bridges for first-party bundled pages
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-004`

## SEC-MOB-005 Android components exported only when needed
high | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: Exported component is needed for a documented integration with another app
Intent: Exported activities, services, receivers, and providers are entry points for other apps.
Checks:
  - Check android:exported and intent filters
  - Verify permission protection on exported components
Mode: ai-assisted. Look in: app/src/main/AndroidManifest.xml and any flavor or library manifests: activity, service, receiver, provider, android:exported | Intent filters on components, including android.intent.action.VIEW and custom actions | Permission attributes: android:permission, android:readPermission, android:writePermission, grantUriPermissions
FAIL when:
  - Exported service, receiver, or provider with no permission and no intent validation
  - Content provider with exported=true and no read or write permission
  - Activity with exported intent-filter that performs sensitive actions
PASS/ACCEPT when:
  - Non-launcher components have android:exported=false
  - Exported components require a permission
  - Launcher activity marked exported
  - Exported component guarded by signature-level permission and input validation
Exceptions:
  - Launcher activity and documented integrations
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-005`

## SEC-MOB-006 Implicit and mutable PendingIntents avoided
medium | recommendation | fix risk moderate | autofix none | requires: mobileApp
Intent: Mutable pending intents can be hijacked to perform actions with app identity.
Checks:
  - Check FLAG_IMMUTABLE and explicit intents
Mode: ai-assisted. Look in: PendingIntent.getActivity, getBroadcast, getService calls in Kotlin and Java | Flags passed to PendingIntent: FLAG_MUTABLE, FLAG_IMMUTABLE, 0 flag | Implicit Intent construction inside PendingIntent: Intent(action) without setPackage or component
FAIL when:
  - FLAG_MUTABLE on a PendingIntent wrapping an implicit intent
  - PendingIntent created with flags 0 on targetSdk 31 or higher, which fails at runtime, or with implicit intent
PASS/ACCEPT when:
  - FLAG_IMMUTABLE on all PendingIntents with explicit intents
  - Mutability only where inline reply requires it, with explicit component
  - FLAG_MUTABLE used for a notification inline reply with an explicit component
  - Library-created PendingIntents with safe versions pinned
Exceptions:
  - Cases requiring mutability for inline reply
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-006`

## SEC-MOB-007 Release builds not debuggable and without debug backdoors
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Debuggable flags and test endpoints in release give attackers easy control.
Checks:
  - Check debuggable attribute, test menus, and debug-only routes in release
  - Verify logging verbosity
Mode: ai-assisted. Look in: AndroidManifest.xml android:debuggable and build.gradle buildTypes release debuggable setting | iOS Xcode build settings: DEBUG macro, get-task-allow entitlement in release | Debug menus, dev server URLs, test login, mock endpoints, or feature flags gated only by build type or a hardcoded boolean
FAIL when:
  - android:debuggable="true" or debuggable true in the release buildType
  - Developer menu reachable in release with no build-time exclusion
  - Staging or mock base URL selectable in release
PASS/ACCEPT when:
  - Release buildType is not debuggable
  - Debug-only code excluded by kDebugMode or #if DEBUG or equivalent
  - Debug menu compiled out with a build-time flag that is false in release
  - Internal enterprise test flavor distributed separately with its own signing
Exceptions:
  - Internal enterprise test builds
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-007`

## SEC-MOB-008 Sensitive screens hidden in app switcher and screenshots
low | recommendation | fix risk low | autofix none | requires: mobileApp | confirm: App displays sensitive screens such as financial or health data
Intent: Sensitive content can leak via recents thumbnails and screen capture.
Checks:
  - Check FLAG_SECURE or equivalent and snapshot blurring on sensitive screens
Mode: ai-assisted. Look in: Android: WindowManager.LayoutParams.FLAG_SECURE, window.setFlags, Compose secure flag, screenshot protection APIs | iOS: UIApplicationWillResignActive handlers, sceneWillResignActive, blur overlay views, isSecureTextEntry | Flutter: FlutterSecureScreen or screen protection plugins; React Native screenshot prevention packages
FAIL when:
  - Sensitive screen with no FLAG_SECURE and no background obscuring
  - FLAG_SECURE removed from a screen that previously had it
PASS/ACCEPT when:
  - Sensitive screens set FLAG_SECURE or obscure content on background
  - Non-sensitive screens are not blocked without reason
  - Global secure flag applied to the whole app when sensitive screens exist
  - Blur or placeholder overlay applied on background transition
Exceptions:
  - Non-sensitive screens
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-008`

## SEC-MOB-009 Root and jailbreak detection considered for high-risk apps
low | optional | fix risk low | autofix none | requires: mobileApp | confirm: App handles high-risk data or actions that warrant device integrity signals
Intent: Compromised devices weaken local protections; detection is defense in depth only.
Checks:
  - Check integrity signals such as Play Integrity or App Attest where risk warrants
  - Verify server-side verification of attestation
Mode: ai-assisted. Look in: Root and jailbreak checks: RootBeer, su binary checks, Magisk, Cydia, /private/var/lib/apt, isJailbroken, Play Integrity API, App Attest, DeviceCheck | Backend attestation verification endpoints that receive integrity tokens | Client-only gating code that disables features when a device check fails
FAIL when:
  - Local root check result is the only gate on payments or token access
  - Attestation token accepted by client without server verification
PASS/ACCEPT when:
  - Attestation verdict verified server-side
  - Local checks used only for defense in depth
  - Play Integrity or App Attest verdict verified by backend
  - No device integrity checks in a low-risk app
Exceptions:
  - Low-risk apps
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-009`

## SEC-MOB-010 Release builds are obfuscated and symbols handled
low | optional | fix risk low | autofix none | requires: mobileApp | confirm: App contains proprietary logic or IP where obfuscation adds value
Intent: Obfuscation raises reverse engineering cost though it is not a security boundary.
Checks:
  - Check R8, Dart obfuscation flags, and symbol upload
  - Verify keep rules are not over-broad
Mode: ai-assisted. Look in: Android: minifyEnabled, shrinkResources, proguard-rules.pro, r8 keep rules, mapping.txt upload config | Flutter: flutter build --obfuscate --split-debug-info, Dart symbol directory and upload steps in CI | iOS: bitcode or symbol settings, dSYM upload scripts, Fastlane or Shorebird release lanes
FAIL when:
  - minifyEnabled false on release with sensitive business logic
  - Symbol or mapping files committed to a public repository
PASS/ACCEPT when:
  - R8 minify and shrink enabled for release
  - Dart release lane uses --obfuscate with split debug info stored privately
  - Obfuscation applied in CI release lane instead of the local config
  - Open-source app where obfuscation is not a goal
Exceptions:
  - Open-source apps
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-010`

## SEC-MOB-011 Custom intent and URL inputs validated before use
medium | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App accepts data from other apps through intents or URIs
Intent: Extras and URIs from other apps can inject paths, URLs, and unexpected types.
Checks:
  - Check intent extras validation, content URI path checks, and file provider scoping
  - Verify type checks
Mode: ai-assisted. Look in: Android exported activities and receivers reading getIntent().getStringExtra, getData, Intent extras | Content providers and FileProvider paths in res/xml/file_paths.xml | iOS URL handlers and Universal Link handlers reading query parameters; Flutter and RN link parsers
FAIL when:
  - Intent extra used as a file path or URL with no validation
  - FileProvider root-path entry exposing the whole storage directory
  - Content URI path concatenated without canonical check
PASS/ACCEPT when:
  - Each extra validated for type and bounds
  - FileProvider paths narrowly scoped
  - Input validated with a typed parser and allowlist
  - FileProvider scoped to a single cache subdirectory
Exceptions:
  - Intents from the system only
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-011`

## SEC-MOB-012 Debug logging stripped from release
medium | recommendation | fix risk moderate | autofix none | requires: mobileApp
Intent: Verbose logs expose data to any app with log access on older devices and to bug reports.
Checks:
  - Check logging calls in release path and removal rules
  - Review print and debugPrint usage
Mode: ai-assisted. Look in: Logging calls: Log.d, Log.v, Log.i, println, print, debugPrint, NSLog, os_log, Timber, logger.debug | Logger wrappers and their build-mode gating: BuildConfig.DEBUG, kDebugMode, #if DEBUG | Crash reporters and analytics calls that send log text or request bodies
FAIL when:
  - Token or password written to Log or print in a release path
  - Full HTTP response body logged on every request in release
  - Crash report payload includes user identifiers unscrubbed
PASS/ACCEPT when:
  - Release logging limited to warnings and errors without secrets
  - Debug logs gated by build mode
  - Logger wrapper that drops debug and verbose levels in release
  - Log calls with non-sensitive metadata only
Exceptions:
  - Crash logging with scrubbing
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-012`

## SEC-MOB-013 Biometric gate tied to cryptographic key use
medium | conditional | fix risk moderate | autofix none | requires: mobileApp | confirm: App stores secrets that biometric unlock is meant to protect
Intent: Biometric checks that only flip a boolean can be bypassed on a compromised device.
Checks:
  - Check whether biometric authentication unlocks a Keystore or Keychain key
  - Review fallback behaviour
Mode: ai-assisted. Look in: Android BiometricPrompt, BiometricManager, androidx.biometric; setUserAuthenticationRequired, setInvalidatedByBiometricEnrollment, Keystore KeyGenParameterSpec | iOS LAContext, evaluatePolicy, SecAccessControlCreateWithFlags with .biometryCurrentSet, Keychain access control | Flutter local_auth with flutter_secure_storage, React Native biometric libraries
FAIL when:
  - onAuthenticationSucceeded sets an in-memory flag that gates access to stored tokens
  - Secret stored in plain storage with biometric only as a UI gate
  - Fallback to a password stored in the app
PASS/ACCEPT when:
  - Key created with user-authentication-required bound to biometric
  - Fallback uses device credential
  - Biometric prompt that unlocks a Keystore or Keychain key used for the secret
  - Convenience unlock for low-sensitivity screens with no stored secret
Exceptions:
  - Convenience unlock for low-sensitivity screens
Full procedure and acceptance criteria: `qualityguard rules explain SEC-MOB-013`
