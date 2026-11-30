# Flutter and Dart guidance for auditors

Verify every API against current docs (docs.flutter.dev, dart.dev, pub.dev) before reporting. Where unsure, say "verify against current docs".

## Where the code lives

- `pubspec.yaml`: dependencies, SDK constraint (`environment.sdk`), `flutter.assets`, `version: x.y.z+build`.
- `lib/main.dart`: entry point (`void main()`, `WidgetsFlutterBinding.ensureInitialized()`, `runApp`). Error handler setup usually lives here.
- `lib/**`: app code. Routing usually in `lib/router*.dart`, `lib/app_router.dart` or `lib/routing/`.
- `lib/l10n/*.arb`, `l10n.yaml`: localization.
- `analysis_options.yaml`: lint rules (check for `use_build_context_synchronously`, `avoid_print`, `unawaited_futures`).
- `test/`, `integration_test/`: tests.
- `android/`, `ios/`, `macos/`, `web/`, `linux/`, `windows/`: platform runners. Platform config is listed below.

## Dart language notes

- Sound null safety. `late` fields read before assignment throw `LateInitializationError`. Check `late` fields assigned only in async callbacks.
- Unawaited futures swallow errors. Look for calls returning `Future` without `await`, `unawaited(...)` or `.catchError`, especially in `initState`, `onPressed` and `main`.
- `catch (_) {}` and `catch (e) { }` with no logging or rethrow hide failures. Valid when the code documents a deliberate fallback.
- `dynamic` JSON: `jsonDecode` returns `dynamic`; unchecked `as` casts throw at runtime. Typed parsing or `is` checks are valid equivalents.
- Dart 3 records, sealed classes and `switch` expressions give exhaustiveness checks. Do not report a missing default on an exhaustive sealed switch.
- Override `==` and `hashCode` together, or use `Equatable`/`freezed`/records. Mutable objects used as `Map` keys or in `Set`s are a bug.
- `print` is not stripped in release. Use `debugPrint` for debug-only output, `kDebugMode` guards, or a logger. Logging tokens, passwords or PII is a finding.
- `assert(...)` bodies are stripped in release builds. Do not rely on `assert` for security or input validation.
- `compute(...)` or `Isolate.run(...)` for CPU-heavy work; `Isolate.run` is the modern form.
- Integer division: `~/` for integers; `/` yields `double`. Money or quantities stored as `double` are a finding.
- `DateTime.now()` is local time; `DateTime.now().toUtc()` for storage. Valid when the app documents timezone handling.

## Widget lifecycle

- `initState`: call `super.initState()` first. Do not look up inherited widgets here (`Theme.of`, `MediaQuery.of`, `Provider.of` with listen). Use `didChangeDependencies`, or defer with `WidgetsBinding.instance.addPostFrameCallback`.
- `didChangeDependencies`: may run many times. Re-subscribing here without cancelling the previous subscription is a leak.
- `didUpdateWidget(oldWidget)`: compare `widget` with `oldWidget`. Recreate controllers or streams that depend on a changed parameter; otherwise the State keeps stale data.
- `build`: must be pure. Flag subscriptions, timers, `Future` starts, controller creation or navigation inside `build`.
- `FutureBuilder(future: ...)` and `StreamBuilder(stream: ...)` with a call expression inside `build` re-run on every rebuild. Store the future/stream in a field set in `initState`. Valid equivalents: a provider/Bloc that owns the future.
- `dispose`: release owned resources, then call `super.dispose()` last.
- `setState` after `dispose` throws. Async callbacks must check `if (!mounted) return;` before `setState`.
- `setState` during `build` is an error; move state changes to callbacks.
- Keys: `ValueKey`/`ObjectKey` for list items that hold state; a `GlobalKey` should be rare and justified.
- Search: `initState`, `dispose`, `didUpdateWidget`, `FutureBuilder(`, `StreamBuilder(`, `addPostFrameCallback`, `mounted`.

## Disposal checklist

Each object below must be disposed by its owner, or be created by a framework that disposes it.

| Object | Disposal | Valid equivalent |
|---|---|---|
| `TextEditingController` | `dispose()` | Created via `flutter_hooks` `useTextEditingController`; owned by a `ChangeNotifierProvider(create:)` |
| `FocusNode` | `dispose()` if created by the State | Passed in from a parent that disposes it |
| `AnimationController` | `dispose()` | Created by `flutter_hooks` `useAnimationController` |
| `ScrollController`, `PageController`, `TabController` | `dispose()` | Framework-owned `TabController` from `DefaultTabController` |
| `StreamSubscription` | `cancel()` | `StreamBuilder` (manages it) |
| `Timer` / `Timer.periodic` | `cancel()` | `Ticker` owned by the State |
| `StreamController` | `close()` | Owned by a Bloc/Cubit that closes it |
| `ValueNotifier`, `ChangeNotifier` | `dispose()` | Created via `ChangeNotifierProvider` |
| `WidgetsBindingObserver` | `WidgetsBinding.instance.removeObserver(this)` | `AppLifecycleListener` with `dispose()` |
| `AppLifecycleListener` | `dispose()` | |
| `OverlayEntry` | `remove()` then `dispose()` | |
| `Ticker` via `SingleTickerProviderStateMixin` | Mixin requires controllers to be disposed; a controller left alive fails an assertion | |
| HTTP clients (`http.Client`, `Dio`) | `close()` / `close(force:)` | Singleton client for app lifetime |
| WebSocket, `RawDatagramSocket` | `close()` | |

Notes:
- `TickerProviderStateMixin` with an undisposed controller is a finding only when the controller is owned by the State.
- Timers and subscriptions started in `initState` must be cancelled in `dispose`. Check for `dispose` existence, not just field existence.
- Flag `Future.delayed` or `Timer` callbacks that call `setState` without a `mounted` check.

## BuildContext across async gaps

- After any `await`, using `context` (`Navigator.of`, `ScaffoldMessenger.of`, `Theme.of`, `context.go`, `context.read`, `showDialog`) without a mounted check is a bug. Check is `if (!context.mounted) return;` (in a `State`: `if (!mounted) return;`).
- Valid equivalents: capture the object before the `await` (`final messenger = ScaffoldMessenger.of(context);`, `final nav = Navigator.of(context);`), or call the function from a Bloc/Notifier that holds no context.
- Do not store `BuildContext` in fields or static variables.
- `showDialog` returns a route-local context; `Navigator.pop` for dialogs must use the dialog's `context` or `Navigator.of(context, rootNavigator: ...)` as intended.
- Lint `use_build_context_synchronously` (in `analysis_options.yaml` via `flutter_lints`) catches many cases; absence of the lint is not a finding by itself.

## Keyboard dismissal and inset handling

- `Scaffold.resizeToAvoidBottomInset` defaults to `true`. Setting `false` requires the body to handle the keyboard itself (scrollable content, `Padding` with `viewInsets`).
- Read insets with `MediaQuery.viewInsetsOf(context).bottom` (rebuilds only on inset changes) rather than `MediaQuery.of(context).viewInsets`.
- Dismiss keyboard: `FocusManager.instance.primaryFocus?.unfocus()` or `FocusScope.of(context).unfocus()`. Wrap forms in `GestureDetector(behavior: HitTestBehavior.opaque, onTap: ...)` or set `onTapOutside`. Verify `TextField` default `onTapOutside` behavior against current docs.
- Scrollable forms: `ListView`/`SingleChildScrollView` with `keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag`.
- Bottom-anchored buttons above the keyboard: `Padding(padding: EdgeInsets.only(bottom: viewInsets.bottom))` or `bottomNavigationBar` inside a scaffold that resizes.
- `TextInputAction.next` with `FocusNode.nextFocus()` or `FocusScope.of(context).nextFocus()`; `onFieldSubmitted` for `done`.
- Autofill: `AutofillGroup` plus `autofillHints`.
- Do not use `dart:io` `Platform` for platform checks in code that runs on web; use `defaultTargetPlatform` or `kIsWeb`.
- Static validators: `UX-INP-001` (editable field with no dismissal mechanism) and `UX-INP-003` (typed label without `keyboardType`). Do not re-report these as review findings.

## SafeArea and layout

- `SafeArea` (or `MediaQuery.paddingOf` / `viewPaddingOf`) around content that touches screen edges. An `AppBar` handles the top inset; bottom CTAs need `bottom: true`.
- Landscape and notches: check left and right insets.
- Edge-to-edge (Android 15+ targets): content drawn under system bars must respect `viewPadding`. Verify behavior against current Flutter and Android docs.
- `RenderFlex overflowed` is a runtime layout failure: fixed heights and unbounded `Column` children inside scrollable parents. Look for `Row`/`Column` with `Expanded` missing inside `ListView`.
- `Text` long strings need `overflow` or wrapping; check fixed-width containers under text scaling (`MediaQuery.textScalerOf`).

## Navigation and back handling

- Navigator 1.0: `Navigator.push`, `Navigator.pop`, `MaterialPageRoute`.
- Navigator 2.0 / go_router: `context.go` replaces the stack, `context.push` adds, `context.pop` removes. `GoRouter.redirect` for auth gating; `ShellRoute` and `StatefulShellRoute` for tabs with preserved state.
- Back handling: `PopScope(canPop: false, onPopInvokedWithResult: (didPop, result) { ... })` (3.22+; older code uses `onPopInvoked`). `WillPopScope` is deprecated; flag it as legacy, not as a missing guard.
- Unsaved changes: `PopScope(canPop: !dirty, ...)` with a confirmation dialog is the valid pattern.
- Android predictive back: opt in with `android:enableOnBackInvokedCallback="true"` on the activity or application. Without it, `PopScope` behavior is limited. Verify current requirement.
- `context.go` from a pushed route loses the back stack; use `context.push` when the user should return.
- Search: `PopScope`, `WillPopScope`, `onPopInvoked`, `canPop`, `Navigator.pop`, `context.go(`, `context.push(`, `BackButtonListener`.
- Valid equivalents: a `PopScope` in a shared wrapper, a router-level redirect that enforces the same rule.

## AppLifecycleState

- `WidgetsBindingObserver.didChangeAppLifecycleState` or `AppLifecycleListener` (3.13+) with `onPause`, `onResume`, `onInactive`, `onHide`, `onShow`, `onDetach`, `onRestart`, `onStateChanged`.
- States: `resumed`, `inactive`, `hidden`, `paused`, `detached`. `hidden` is available from 3.13.
- Save drafts and sensitive state on `paused`/`hidden`. Do not rely on `detached` firing; the OS may kill the process first.
- Clear sensitive UI (blur or secure screen) on `inactive` if the app shows secrets; verify platform requirements.
- Process death restoration: `RestorationMixin` with `RestorableProperty` (`RestorableInt`, `RestorableTextEditingController`) or persisted state in storage. Valid: restoration via go_router `initialLocation` from a persisted route.
- Search: `WidgetsBindingObserver`, `AppLifecycleListener`, `didChangeAppLifecycleState`, `RestorationMixin`, `restorationId`.

## Error handlers

- Framework errors: `FlutterError.onError = (details) { ... }`. Default prints to console in debug; in release, unhandled errors need a reporter.
- Uncaught async and engine errors: `PlatformDispatcher.instance.onError = (error, stack) { report(error, stack); return true; };`. Returning `true` marks handled.
- Zone alternative: `runZonedGuarded(() async { WidgetsFlutterBinding.ensureInitialized(); ... }, (e, s) { ... })`. Binding and `runApp` must be in the same zone.
- Isolate errors: `Isolate.current.addErrorListener` or `RawReceivePort` pair.
- `ErrorWidget.builder` customization in release shows a friendly message instead of the red box.
- Crash reporters (Crashlytics: `FirebaseCrashlytics.instance.recordFlutterFatalError`; Sentry: `SentryFlutter.init`) that set these handlers are valid equivalents; check the wrapper, not `main`.
- Findings: handlers that set `return false` for unhandled errors without reporting; `catch` blocks that swallow errors in release; error text containing tokens or PII sent to reporters.

## Platform configuration files

- `pubspec.yaml`: version `x.y.z+build`; `environment.sdk` pinned range; dependencies with version constraints; no secrets in `flutter.assets`.
- `ios/Runner/Info.plist`:
  - Each `NS*UsageDescription` must exist for a permission the app uses (`NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSLocationWhenInUseUsageDescription`, `NSFaceIDUsageDescription`, `NSContactsUsageDescription`). Missing keys crash on access.
  - `CFBundleURLTypes` for custom schemes; `LSApplicationQueriesSchemes` for `canLaunchURL` schemes.
  - `NSAppTransportSecurity`: avoid `NSAllowsArbitraryLoads`.
  - `ITSAppUsesNonExemptEncryption` declared when relevant.
  - `UIBackgroundModes` only for modes actually used.
- `ios/Runner/PrivacyInfo.xcprivacy`: `NSPrivacyTracking`, `NSPrivacyTrackingDomains`, `NSPrivacyCollectedDataTypes`, `NSPrivacyAccessedAPITypes` with reason codes for required-reason APIs (for example UserDefaults, file timestamps, system boot time). Plugins ship their own manifests; the app manifest must still cover app-level usage. Verify reason codes against Apple docs.
- `ios/Runner/Runner.entitlements`: `aps-environment`, `com.apple.developer.associated-domains` (`applinks:`), Keychain access groups, Sign in with Apple. Entitlements must match provisioning.
- `ios/Podfile`: `platform :ios, 'x'` minimum deployment target must match plugin minimums.
- `android/app/src/main/AndroidManifest.xml`:
  - `android:exported` is required on activities with intent filters (targetSdk 31+).
  - `<uses-permission>` only for used permissions. Check `POST_NOTIFICATIONS`, `ACCESS_FINE_LOCATION`, `CAMERA`.
  - `android:usesCleartextTraffic="false"` or a `networkSecurityConfig`.
  - `android:allowBackup`: review for sensitive data.
  - `android:enableOnBackInvokedCallback="true"` for predictive back.
  - `<queries>` for package visibility (`canLaunchUrl` or intent resolution).
  - `android:autoVerify="true"` on App Links intent filters.
- `android/app/build.gradle(.kts)`:
  - `minSdk`, `targetSdk` (Flutter defaults come from `flutter.minSdkVersion`/`flutter.targetSdkVersion`). Google Play sets a minimum target API each year; verify the current requirement.
  - `signingConfigs` must read `key.properties` from outside version control. Release must not use the debug signing config.
  - `buildTypes.release`: `minifyEnabled`, `shrinkResources`, `proguardFiles`.
  - `productFlavors` for `--flavor`.
- `android/settings.gradle(.kts)` and `gradle-wrapper.properties`: AGP and Kotlin versions compatible with the Flutter SDK; verify compatibility table.
- `android/key.properties`, `*.jks`, `google-services.json`, `GoogleService-Info.plist`: must not be committed unless intentionally public. Flag committed signing keys as high risk.

## Deep links

- Use `app_links` (`AppLinks().uriLinkStream`, `getInitialLink`). `uni_links` is unmaintained; flag as a legacy dependency.
- Route the link through go_router (`initialLocation` or `GoRouter.routerDelegate` with `redirect`) so auth gating applies.
- Android: intent filter with `android:autoVerify="true"` and `https` host; `/.well-known/assetlinks.json` must match package and signing cert.
- iOS: `applinks:` in Associated Domains entitlement; `/.well-known/apple-app-site-association` served over HTTPS without redirects. Verify format against current Apple docs.
- Custom schemes: `CFBundleURLTypes` (iOS) and intent filter with scheme (Android). Custom schemes are not verified; never trust them for auth.
- Treat all link parameters as untrusted: validate IDs, do not perform destructive actions or payments from a link without a confirmation step.

## Release builds

- Store builds: `flutter build appbundle --release` (Android), `flutter build ipa --release` (iOS). Pass `--flavor` when used.
- Obfuscation: `--obfuscate --split-debug-info=<dir>`; keep the symbols for crash symbolication and do not commit them.
- Config: `--dart-define-from-file=<file>` for non-secret config. `--dart-define` values are compiled into the binary and are not secret.
- Debug-only code: gate with `kDebugMode` or `kReleaseMode`; `assert` is stripped in release.
- `debugShowCheckedModeBanner` and debug menus must not ship in release.
- Verify `flutter analyze` and tests run in CI before release.

## Shorebird (informational)

- If `shorebird.yaml` exists, store releases are produced with `shorebird release` and Dart-only fixes use `shorebird patch`. Patches do not change native code, `Info.plist`, `AndroidManifest.xml`, entitlements, or plugin native code. Config findings in those files still apply to each store release.

## Common false positives

- `Navigator.of(context)` before an `await` in a callback that uses the same synchronous context is fine.
- `Timer` created in a `StatelessWidget` method that is cancelled by a Bloc `close` is not a leak.
- `GlobalKey` used for `FormState` is normal.
- `SafeArea` omitted on a screen with a fixed `AppBar` and no bottom CTA may be fine.
- `setState` after `await` with `mounted` check present is correct.
- Plugin packages list their own permissions; the app only needs `NS*` keys and manifest entries it triggers.

## Common valid equivalents (do not report)

- `PopScope` in a reusable wrapper instead of each screen.
- `flutter_hooks` or Riverpod `ref.onDispose` in place of manual `dispose`.
- A crash reporter's error handler installed in a helper that `main` calls.
- A router `redirect` in place of a screen-level auth check.
