# iOS guidance for auditors (Swift, SwiftUI, UIKit)

Verify every API against current Apple docs (developer.apple.com/documentation) before reporting. Where unsure, say "verify against current docs". Do not use browser automation on Apple sites; reference docs from the repository or an approved source.

## Where the code lives

- `*.xcodeproj/project.pbxproj` or `*.xcworkspace`, `Package.swift` (SwiftPM), `Podfile` (CocoaPods), `Cartfile`.
- App target folder (commonly `<AppName>/`): `*App.swift` (`@main` SwiftUI `App`) or `AppDelegate.swift` / `SceneDelegate.swift` (UIKit).
- `Info.plist` (or build settings `INFOPLIST_KEY_*` in newer projects), `*.entitlements`, `PrivacyInfo.xcprivacy`, `Assets.xcassets`, `Localizable.xcstrings` or `*.lproj/Localizable.strings`.
- `*Tests/`, `*UITests/`: XCTest and Swift Testing (`@Test`).
- `.xcconfig` files: build settings per configuration.
- `fastlane/`, `.github/workflows/` for signing and release lanes.

## Swift language notes

- Optionals: force unwrap (`!`) and `try!` crash at runtime. Flag them in production paths, not in tests or constants the compiler guarantees.
- `try?` silently discards errors; valid when the failure is intentionally ignored and documented.
- `Codable` decode failures from networks must be handled; `try` without `do/catch` in a `Task` drops errors.
- Concurrency: Swift 6 strict concurrency enforces `Sendable`. `@MainActor` for UI state; `Task { }` inherits actor isolation from its context, `Task.detached` does not.
- `async let` and task groups cancel children on error; check cancellation with `Task.checkCancellation()` in long loops.
- `weak self` in closures that outlive the object: `Task`, `NotificationCenter` blocks, `Timer` blocks, Combine `sink`. Strong `self` cycles leak; valid when the closure is not retained by the object.
- `Combine` `AnyCancellable` must be stored; a discarded cancellable cancels immediately.
- `String(format:)` with user input is a format-string hazard; use interpolation.
- Search: `!` on optionals in production code, `try!`, `try?`, `Task {`, `Task.detached`, `sink`, `AnyCancellable`, `[weak self]`, `@MainActor`.

## App lifecycle and state restoration

- SwiftUI: `@Environment(\.scenePhase)` with `.active`, `.inactive`, `.background`. Save drafts on `.background`.
- UIKit: `UIApplicationDelegate` (`applicationDidEnterBackground`, `applicationWillTerminate`) for app-level; `UISceneDelegate` (`sceneDidEnterBackground`, `sceneWillEnterForeground`) when scenes are adopted. If the project adopts scenes (`UIApplicationSceneManifest` in Info.plist), lifecycle callbacks belong in the scene delegate.
- Background tasks: `beginBackgroundTask(withName:)` must be paired with `endBackgroundTask`. `BGTaskScheduler` tasks must call `setTaskCompleted`.
- Process termination: `applicationWillTerminate` is not guaranteed; do not rely on it for saving data.
- State restoration (UIKit): `UIViewController.restorationIdentifier` and `encodeRestorableState(with:)`. SwiftUI: `@SceneStorage` and `@AppStorage` (not for secrets).
- Search: `scenePhase`, `sceneDidEnterBackground`, `applicationDidEnterBackground`, `beginBackgroundTask`, `BGTaskScheduler`, `SceneStorage`, `restorationIdentifier`.

## SwiftUI

- Observation: `@State` for view-owned value types; `@StateObject` for view-owned reference models created once; `@ObservedObject` for injected reference types (flags when the view creates the object: it is recreated on each parent update). `@Observable` (iOS 17+) with `@State` for owned instances.
- `@Binding` for child mutation; `@Environment` for shared injected values.
- `.task { }` and `.task(id:)` for async work tied to view lifetime; they cancel automatically on disappear. `.onAppear { Task { ... } }` does not cancel; flag as potential leak or race.
- `.onReceive` and `.onChange` subscriptions are view-scoped; no manual cleanup needed.
- `NavigationStack` with `NavigationPath` or typed `.navigationDestination(for:)`. `NavigationLink` inside `List` is fine.
- Sheets: `.sheet(item:)` or `.sheet(isPresented:)`; use `.interactiveDismissDisabled()` only when unsaved changes exist; pair with a confirmation.
- Keyboard: `@FocusState` with `.focused(_:)`; dismissal via `.scrollDismissesKeyboard(.interactively)` or setting focus to nil. `.submitLabel` and `.onSubmit` for `return`.
- Safe area: content ignores safe area only deliberately (`.ignoresSafeArea()` for backgrounds). Interactive controls must not be placed under the home indicator or Dynamic Island.
- Keyboard avoidance is automatic for `ScrollView`, `Form` and `List` in SwiftUI; custom layouts with bottom CTAs need `.safeAreaInset(edge: .bottom)`.
- Back handling: `NavigationStack` pops with the system gesture; intercepting requires a custom binding on the path. `.navigationBarBackButtonHidden(true)` with no replacement escape is a finding.

## UIKit

- View controller lifecycle: `viewDidLoad` (one-time setup), `viewWillAppear`/`viewDidAppear` (subscribe, start timers), `viewWillDisappear`/`viewDidDisappear` (unsubscribe, stop timers), `deinit` for final cleanup.
- Keyboard: `UIKeyboardWillShowNotification` / `keyboardLayoutGuide` (iOS 15+) for insets; `UIKeyboardWillHideNotification` observers must be removed or use block-based observers that are retained by the token.
- Dismiss keyboard: `view.endEditing(true)`, `UITapGestureRecognizer` with `cancelsTouchesInView = false`, `keyboardDismissMode` on scroll views.
- Safe area: `safeAreaLayoutGuide` or `view.safeAreaInsets`; `additionalSafeAreaInsets` for custom containers.
- Navigation: `UINavigationController` `popViewController`, `popToRootViewController`; `UIAdaptivePresentationControllerDelegate.presentationControllerDidAttemptToDismiss` for unsaved changes on modal sheets (`isModalInPresentation = true` blocks dismissal, pair with a confirmation).
- Memory: retain cycles from closures capturing `self` on `UIViewController`, delegates declared `strong` (should be `weak`), `NotificationCenter` observers with selector-based APIs are auto-removed on iOS 9+, block-based observers need manual removal or token retention.
- Search: `viewDidDisappear`, `deinit`, `keyboardLayoutGuide`, `UIKeyboardWillShowNotification`, `isModalInPresentation`, `presentationControllerDidAttemptToDismiss`, `weak var delegate`.

## Keyboard and text input

- `UITextField` / `UITextView`: `keyboardType`, `textContentType` (for autofill), `returnKeyType`, `autocorrectionType`, `isSecureTextEntry` for passwords.
- Typed fields (email, phone, URL) must set matching `keyboardType`; overlaps with the Flutter static rule `UX-INP-003` (review-only on iOS).
- Passwords: `textContentType = .password` or `.newPassword`; disable autocorrect for codes.

## Error handling and crash reporting

- Uncaught exceptions: `NSSetUncaughtExceptionHandler` captures Objective-C exceptions only; Swift runtime traps (force unwrap failures, index out of range) produce signals not caught there. Crash reporters (Crashlytics, Sentry) install their own handlers.
- Signals: `signal(SIGABRT, ...)` handlers are fragile; do not rely on them as the only reporting path.
- `os.Logger` (`Logger(subsystem:category:)`) with `privacy: .private` for user data; `print` in release is not stripped.
- Findings: error descriptions containing tokens or PII sent to analytics; `catch` blocks that swallow errors in release.

## Networking

- `URLSession` default timeouts: `timeoutIntervalForRequest` (60s default) and `timeoutIntervalForResource` (7 days default). Custom timeouts on `URLRequest` or `URLSessionConfiguration`.
- Cancel tasks on dismissal: store `URLSessionDataTask` and call `cancel()`; `async` `data(for:)` respects `Task` cancellation.
- ATS: `NSAppTransportSecurity` in `Info.plist`; `NSAllowsArbitraryLoads` must be justified. Certificate pinning is a valid equivalent only when implemented in `URLSessionDelegate` with a clear fallback policy.
- Retries: exponential backoff; idempotent requests only.
- Search: `URLSession.shared`, `timeoutInterval`, `NSAllowsArbitraryLoads`, `URLSessionDelegate`, `didReceive challenge`.

## Storage and secrets

- Secrets (tokens, passwords, keys): Keychain via `SecItemAdd` / `SecItemUpdate`, or a wrapper such as KeychainAccess. Check `kSecAttrAccessible`: use `WhenUnlockedThisDeviceOnly` or `AfterFirstUnlockThisDeviceOnly` for background-needed items; avoid `kSecAttrAccessibleAlways`.
- `UserDefaults` (`@AppStorage`) is plaintext and unencrypted; not for secrets or PII.
- Files: `FileProtectionType` (`.complete` for sensitive files); `Documents/` is backed up to iCloud unless excluded (`isExcludedFromBackup`).
- Keychain items survive app deletion on iOS; check logout clears them.
- Search: `SecItemAdd`, `kSecAttrAccessible`, `UserDefaults`, `@AppStorage`, `isExcludedFromBackup`, `FileProtectionType`.

## Permissions

- Each protected resource needs a usage string in `Info.plist` (or `INFOPLIST_KEY_NSCameraUsageDescription` in build settings): `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription` (`NSPhotoLibraryAddUsageDescription` for add-only), `NSLocationWhenInUseUsageDescription`, `NSFaceIDUsageDescription`, `NSContactsUsageDescription`, `NSUserTrackingUsageDescription`. Missing keys crash on first access.
- Check permission state before use; handle denial and "limited" photo access.
- ATT (`ATTrackingManager.requestTrackingAuthorization`) is required before tracking; check the privacy policy and `PrivacyInfo.xcprivacy` tracking declarations match.
- Background modes in `UIBackgroundModes` only for modes implemented.
- Search: `NS.*UsageDescription`, `requestAuthorization`, `requestTrackingAuthorization`, `UIBackgroundModes`.

## Privacy manifest and entitlements

- `PrivacyInfo.xcprivacy`: `NSPrivacyTracking`, `NSPrivacyTrackingDomains`, `NSPrivacyCollectedDataTypes`, `NSPrivacyAccessedAPITypes` with reason codes for required-reason APIs (`UserDefaults` CA92.1, file timestamp C617.1, system boot time 35F9.1, disk space E174.1, active keyboard 3EC4.1 and others). Verify codes against current Apple docs.
- The app manifest must cover app-level API usage; third-party SDK manifests cover their own usage.
- Entitlements (`*.entitlements`): `aps-environment`, `com.apple.developer.associated-domains`, `keychain-access-groups`, `com.apple.developer.applesignin`, `com.apple.developer.in-app-payments`, `com.apple.security.app-sandbox` (macOS). Entitlements must match the provisioning profile and capabilities enabled in the target.
- Do not report a missing StoreKit entitlement; IAP does not require one.

## Deep links and universal links

- Custom schemes: `CFBundleURLTypes` in `Info.plist`; handle in `application(_:open:options:)` (UIKit) or `.onOpenURL` (SwiftUI).
- Universal links: `applinks:` in Associated Domains entitlement; handle with `NSUserActivity` (`application(_:continue:restorationHandler:)`) or `.onContinueUserActivity(NSUserActivityTypeBrowsingWeb)`. `apple-app-site-association` served over HTTPS with no redirect.
- Handle the link only after the user session is ready; validate all parameters before acting.
- `LSApplicationQueriesSchemes` for `canOpenURL` checks, limited to schemes actually queried.

## Purchases

- StoreKit 2 (`Product`, `Transaction.currentEntitlements`, `Transaction.updates`). Keep the `Transaction.updates` listener alive for the app lifetime (`Task.detached` or stored `Task`) and call `finish()` on verified transactions.
- Verify entitlements on the server for paid features; client-only checks are not sufficient.
- Restore purchases control is required for subscriptions; verify against current guidelines.
- Search: `Transaction.updates`, `finish()`, `currentEntitlements`, `SKPaymentQueue`, `AppStore.sync`.

## Localization and accessibility

- String Catalog (`Localizable.xcstrings`) or `.strings` files; `String(localized:)` and `LocalizedStringKey` in SwiftUI.
- Accessibility: `.accessibilityLabel`, `.accessibilityHint`, `.accessibilityAddTraits`, `.accessibilityElement(children: .combine)`. UIKit: `accessibilityLabel`, `isAccessibilityElement`, `accessibilityTraits`.
- Dynamic Type: use text styles (`.font(.body)`, `UIFont.preferredFont(forTextStyle:)`); fixed font sizes need justification. `adjustsFontForContentSizeCategory = true` in UIKit.
- Reduce Motion: check `accessibilityReduceMotion` (`@Environment(\.accessibilityReduceMotion)`) before custom animations.

## Release configuration

- Signing: automatic or manual signing per configuration; no production certificates or private keys committed. `*.p12` and `*.mobileprovision` must not be in the repo.
- Build settings: `SWIFT_STRICT_CONCURRENCY`, `SWIFT_ACTIVE_COMPILATION_CONDITIONS` (`DEBUG`-only code), `ENABLE_TESTABILITY` off in release, `GCC_OPTIMIZATION_LEVEL` default.
- `Info.plist`: `CFBundleShortVersionString`, `CFBundleVersion`; `ITSAppUsesNonExemptEncryption` set when the app uses only exempt encryption.
- Debug-only code (`#if DEBUG`) must not ship debug endpoints or test accounts.
- Upload and submission (`xcodebuild archive`, `altool`, `notarytool`) is out of scope for audits; the modification policy forbids publishing builds.

## Common false positives

- `!` on a value the compiler guarantees (e.g. `Bundle.main.url(forResource:)` for a bundled asset) is typically a deliberate invariant; report only when inputs are external.
- `try?` on best-effort cache writes is acceptable.
- `UserDefaults` for non-sensitive settings is correct.
- `NSSetUncaughtExceptionHandler` absence is not a finding when a crash reporter is installed.
- Missing `PrivacyInfo.xcprivacy` in an app with no third-party SDKs using required-reason APIs may still be a finding; verify actual API usage before reporting.

## Common valid equivalents (do not report)

- `Task` cancellation via `.task` modifier instead of stored handles.
- Keyboard avoidance via `keyboardLayoutGuide` instead of manual notifications.
- Keychain access via a wrapper library with the same accessibility attributes.
- Universal link routing through a central router instead of per-screen handling.
