# React Native and Expo guidance for auditors

Verify every API and library version against current docs (reactnative.dev, docs.expo.dev, npm) and the project's `package.json` before reporting. Where unsure, say "verify against current docs".

## Where the code lives

- `package.json`: dependencies, `scripts`, `engines`. Lockfile: `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml` or `bun.lockb`.
- Entry: `index.js` (bare, `AppRegistry.registerComponent`), or `index.ts` / `App.tsx` (Expo, `registerRootComponent`).
- `src/` or `app/`: screens and components. Expo Router uses `app/` file-based routes and `_layout.tsx`.
- `app.json` / `app.config.js|ts` (Expo): name, `version`, `ios.buildNumber`, `android.versionCode`, `ios.infoPlist`, `android.permissions`, `android.intentFilters`, `ios.associatedDomains`, `plugins`, `scheme`.
- `eas.json` (Expo Application Services): build profiles and environment variables.
- `metro.config.js`: bundler config.
- `ios/` (Podfile, `Info.plist`, `*.entitlements`, `PrivacyInfo.xcprivacy`, `*.xcodeproj`) and `android/` (`AndroidManifest.xml`, `app/build.gradle`, `gradle.properties`, `proguard-rules.pro`) for bare projects. Expo prebuild regenerates these from `app.config`; check `ios/` and `android/` are committed only if intended.
- `__tests__/`, `*.test.tsx`, `e2e/` (Detox, Maestro): tests.

## Expo notes

- Managed workflow: native config comes from `app.config` and config plugins; manual edits to `ios/` or `android/` are overwritten by `expo prebuild --clean`. Flag native edits in a managed project that will be lost, not as security issues.
- Config plugins run during prebuild; permission strings and entitlements belong in the plugin config, not hand-edited files.
- Environment variables: `EXPO_PUBLIC_*` values are embedded in the JS bundle and are not secret. Secrets must not use this prefix.
- `expo-constants` `extra` is also bundled; same rule applies.
- EAS builds: `eas.json` profiles define `channel`, `distribution` and `env`. Verify production profiles do not point to dev backends.
- OTA updates (`expo-updates`): updates are JavaScript and asset changes only; native changes need a new store build. Runtime version must change when native code changes.
- Expo Router: `app/_layout.tsx` owns the stack; deep links map to file routes. Use `router.back()` guarded by `router.canGoBack()`.
- `expo-secure-store` and `expo-linking`, `expo-notifications`, `expo-camera` are first-party; prefer them over unmaintained community packages.
- Expo Go is not a release target; features needing custom native modules fail there.

## Lifecycle and effects

- `useEffect` must return a cleanup for every subscription, timer, listener and socket it creates. Check the dependency array: missing dependencies cause stale closures; objects or functions created in render cause effect loops.
- `AppState.addEventListener('change', handler)` returns a subscription; call `.remove()` in cleanup. The old `removeEventListener` is removed in current RN; verify.
- `Keyboard.addListener(...)` returns a subscription; `.remove()` on cleanup.
- `Linking.addEventListener('url', ...)` returns a subscription; remove it.
- `BackHandler.addEventListener('hardwareBackPress', handler)` returns a subscription; remove it. A handler returning `true` consumes the back press.
- `setInterval` / `setTimeout` must be cleared. Callbacks that call `setState` after unmount need a mounted ref guard.
- Async work in effects: use an `ignore` flag or `AbortController` to drop stale results.
- Search: `useEffect`, `addEventListener`, `addListener`, `setInterval`, `setTimeout`, `AbortController`.

## Keyboard and insets

- Use `KeyboardAvoidingView` with `behavior` set per platform (`padding` on iOS, `height` or none on Android when `adjustResize` is in effect). Verify the default for the project's Android windowing config.
- `Keyboard.dismiss()` for tap-outside dismissal; wrap with `TouchableWithoutFeedback` or `Pressable` and `accessible={false}` where needed.
- `ScrollView` with `keyboardShouldPersistTaps="handled"` so buttons still receive taps while the keyboard is open.
- `FlatList`/`ScrollView` with `keyboardDismissMode="on-drag"` or `"interactive"`.
- `TextInput` `returnKeyType`, `onSubmitEditing`, `blurOnSubmit` (for multi-line forms set false), `autoComplete`, `textContentType`, `keyboardType`.
- Static analysis note: the project's `UX-INP-*` rules do not have an implemented static validator for React Native; treat keyboard findings as review-only.

## SafeArea

- `SafeAreaView` from `react-native` is iOS-only in current releases; use `SafeAreaProvider` + `SafeAreaView` or `useSafeAreaInsets()` from `react-native-safe-area-context`.
- Expo Router and `react-navigation` headers consume insets; double-padding is a visual bug, not a security finding.
- Check bottom CTAs and tab bars for `useSafeAreaInsets().bottom`.
- Android edge-to-edge: verify behavior on Android 15+ target SDKs against current docs.

## Navigation and back handling

- React Navigation: `navigation.goBack()`, `navigation.navigate()` (merges with existing routes), `navigation.reset()` (replaces stack, used for auth flows), `navigation.popToTop()`.
- Unsaved changes: `navigation.addListener('beforeRemove', e => { e.preventDefault(); ... })`. The listener returns an unsubscribe function; call it in cleanup.
- Android hardware back: `BackHandler` is the mechanism for custom behavior; React Navigation handles default back for stacks.
- iOS swipe-back can be disabled with `gestureEnabled: false`; flag only when it blocks a required escape path.
- Expo Router: `router.back()` on an empty stack does nothing; guard with `router.canGoBack()`.
- Search: `beforeRemove`, `BackHandler`, `navigation.reset`, `router.back`, `gestureEnabled`.

## Storage and secrets

- Secrets (tokens, refresh tokens, passwords): `expo-secure-store` (Keychain/Keystore) or `react-native-keychain`. AsyncStorage and MMKV are not secure storage.
- `@react-native-async-storage/async-storage` and `react-native-mmkv` are valid for non-sensitive settings. MMKV supports `encryptionKey`; a hardcoded key is not real encryption.
- Do not persist PII in plain caches; check React Query persistence (`persistQueryClient`) storage target.
- Search: `AsyncStorage.setItem`, `SecureStore.setItemAsync`, `MMKV(`, `Keychain`, `persistQueryClient`.

## Networking and error handling

- `fetch` has no default timeout; use `AbortController` with a timer or a timeout wrapper. `axios` `timeout` option.
- Retries: exponential backoff; retry only idempotent requests.
- Cancel requests on unmount (`AbortController` or React Query's `signal`).
- Global JS errors: `ErrorUtils.setGlobalHandler((error, isFatal) => { ... })`. Verify current API; crash reporters (`@sentry/react-native`, `@react-native-firebase/crashlytics`) install their own handlers.
- Unhandled promise rejections: check for `.catch` or try/catch on `await`. Hermes reports unhandled rejections in dev only, so check release reporting.
- Findings: swallowed errors (`catch (e) {}`), error messages containing tokens sent to reporters.

## Permissions, notifications and deep links

- Permissions: `react-native-permissions` or the Expo module for each permission. Check the permission before use and handle `blocked`/`denied` states.
- iOS usage strings in `Info.plist` (bare) or `ios.infoPlist` / plugin config (Expo) for every permission used: camera, microphone, photo library, location, Face ID, contacts.
- Android permissions in `AndroidManifest.xml` or `android.permissions` (Expo). Remove unused permissions; `POST_NOTIFICATIONS` requires a runtime request on Android 13+.
- Push: `expo-notifications` or `@react-native-firebase/messaging`. Check token refresh handling and that tokens are not logged.
- Deep links: `expo-linking` (`Linking.createURL`, `Linking.addEventListener`, `Linking.getInitialURL`). Expo Router maps URLs to routes. Scheme in `app.json` `scheme` or `CFBundleURLTypes`; universal links need `ios.associatedDomains` and `/.well-known/apple-app-site-association`; Android App Links need `android:autoVerify` and `assetlinks.json`.
- Treat link params as untrusted; validate before navigation or actions.

## Purchases

- `react-native-iap` (StoreKit 2 and Play Billing) or RevenueCat `react-native-purchases`. Verify purchases server-side for entitlements; client-only checks are not sufficient.
- Restore purchases button on iOS is an App Review requirement for subscriptions; verify against current guidelines.

## Localization and accessibility

- `i18next`, `react-i18next`, `expo-localization`. Check hard-coded user-visible strings only when a localization library is already present.
- Accessibility props: `accessibilityLabel`, `accessibilityRole`, `accessibilityState`, `accessibilityHint`; `accessible` on grouped `View`s; `importantForAccessibility` on Android. Icon-only `Pressable`s need labels.
- Dynamic type: `allowFontScaling` and `maxFontSizeMultiplier` on `Text`; do not cap font scale below platform guidance without justification.

## Release configuration

- Bare: `android/app/build.gradle` signing config (no debug signing in release), `minifyEnabled` and ProGuard/R8 rules, `versionCode`/`versionName`. iOS: scheme and build configuration, `Info.plist`, `PrivacyInfo.xcprivacy`.
- Expo: `eas build --profile production`, `app.config` version and `runtimeVersion`. Store submission is out of scope for audits; do not run `eas submit` from an audit.
- Hermes is the default engine; verify `hermesEnabled` in `gradle.properties` and the Podfile flag.
- Remove `console.log` of tokens or PII from release code; verify whether `babel-plugin-transform-remove-console` is configured (Expo default for production builds is verify-only).
- Source maps for crash symbolication must be uploaded to the reporter, not shipped publicly.

## Common false positives

- `StyleSheet.create` returning numbers, not objects, is fine.
- `useEffect` with an empty dependency array that reads only refs and stable setters is correct.
- `KeyboardAvoidingView` may be absent when the screen uses a native-stack header and no inputs.
- `SafeAreaView` from `react-native` on Android is a no-op; flag only as a cross-platform mismatch if the screen relies on it for Android insets.
- `EXPO_PUBLIC_` variables for public keys (Maps, analytics write keys) are expected.

## Common valid equivalents (do not report)

- A custom hook that wraps subscription cleanup in place of inline `useEffect` cleanup.
- React Query or SWR cancellation via `signal` instead of `AbortController` in each component.
- Auth state held in a provider and reset via `navigation.reset` in one place.
- Permission checks done in a shared helper rather than each screen.
