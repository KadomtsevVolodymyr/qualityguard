# Android guidance for auditors (Kotlin, Java, Compose, XML views)

Verify every API and library version against current developer.android.com and the project's Gradle files before reporting. Where unsure, say "verify against current docs".

## Where the code lives

- Root: `settings.gradle(.kts)`, `build.gradle(.kts)`, `gradle.properties`, `gradle/libs.versions.toml` (version catalog), `gradle/wrapper/gradle-wrapper.properties`.
- App module (commonly `app/`): `build.gradle(.kts)`, `proguard-rules.pro`, `google-services.json`, `src/main/AndroidManifest.xml`.
- Sources: `src/main/java/` or `src/main/kotlin/`; resources `src/main/res/` (layouts, `values/strings.xml`, `xml/network_security_config.xml`, `xml/file_paths.xml`, `xml/backup_rules.xml`, `xml/data_extraction_rules.xml`).
- Build variants: `src/debug/`, `src/release/`, flavor directories.
- Tests: `src/test/` (JVM unit), `src/androidTest/` (instrumented), Compose UI tests.
- Entry points: `Application` subclass (`android:name` in manifest), `Activity` (`MainActivity`), `Service`, `BroadcastReceiver`, `ContentProvider`, `WorkManager` workers.

## Kotlin and Java language notes

- Kotlin nullability: `!!` throws `NullPointerException`; platform types from Java (`T!`) can be null. Flag `!!` on external data in production paths.
- Coroutines: `GlobalScope` leaks; use `viewModelScope`, `lifecycleScope` or `repeatOnLifecycle`. `CancellationException` must be rethrown; `catch (e: Exception)` around suspend calls swallows cancellation.
- `Dispatchers.Main` for UI; blocking I/O on Main is an ANR risk. `runBlocking` on Main is a finding.
- `StateFlow`/`SharedFlow` collection in UI: use `collectAsStateWithLifecycle()` in Compose or `repeatOnLifecycle` in Views; `collect` in `onCreate` without lifecycle scope keeps running in background.
- Java: `equals`/`hashCode` pairs; `Serializable` on classes holding secrets; checked exceptions in lambdas.
- `Log.d/i/v` in release: strip with R8 or avoid logging tokens/PII. Search `Log.`, `Timber.`, `println(`.
- Reflection and `Class.forName` with external input is a risk; flag only when input is attacker-controlled.

## Activity and Fragment lifecycle

- `onCreate`: one-time setup, `setContent` (Compose) or `setContentView` (Views), `savedInstanceState` restoration.
- `onStart`/`onStop`: register and unregister receivers and location/sensor listeners when visible; `onResume`/`onPause` for foreground-only work like camera.
- `onSaveInstanceState`: save UI state. `ViewModel` survives configuration changes but not process death; use `SavedStateHandle` for state that must survive process death.
- Fragments: `viewBinding` must be nulled in `onDestroyView`; `viewLifecycleOwner` for observers (not `this`), otherwise observers outlive the view.
- Configuration changes: `android:configChanges` in the manifest disables recreation and must be justified; prefer `ViewModel`.
- Context leaks: do not hold `Activity` in singletons, `ViewModel` or static fields. `applicationContext` is safe for long-lived objects.
- Search: `onDestroyView`, `viewLifecycleOwner`, `configChanges`, `SavedStateHandle`, `onSaveInstanceState`, `lateinit var binding`.

## Jetpack Compose

- `remember` for values that survive recomposition; `rememberSaveable` for values that must survive configuration change and process death (not for secrets).
- `LaunchedEffect(key)` for coroutines tied to composition; the coroutine is cancelled when keys change or the composable leaves. `DisposableEffect(key) { ... onDispose { ... } }` for listeners and callbacks that need explicit removal.
- Side effects in composition body (network calls, `viewModel` mutations, `Log` with side effects) are bugs; move them to effects or event handlers.
- `collectAsStateWithLifecycle()` for flows. `collectAsState()` keeps collecting while stopped.
- State hoisting: stateful composables expose state and events; the ViewModel owns business state.
- Navigation: Navigation Compose (`NavHost`, `composable(route)`) or Navigation 3 (`NavDisplay`, back stack as state). `navController.popBackStack()` for back; `popUpTo` with `inclusive = true` for auth flows.
- Back handling: `BackHandler(enabled = dirty) { ... }` in Compose; `OnBackPressedCallback` (`onBackPressedDispatcher.addCallback(this, callback)`) in Activities; `OnBackPressedDispatcher` replaces deprecated `onBackPressed()`.
- Predictive back: opt in with `android:enableOnBackInvokedCallback="true"` in the manifest for pre-targets, and verify current requirements for targetSdk 36 apps.
- Insets: `Scaffold` applies `innerPadding`; `Modifier.safeDrawingPadding()`, `Modifier.imePadding()`, `WindowInsets.navigationBars`, `WindowInsets.ime`. Edge-to-edge is default on Android 15+ targets; verify.
- Keyboard: `imePadding()` for bottom inputs; `FocusRequester` and `LocalFocusManager.clearFocus()` for dismissal; `KeyboardOptions(imeAction = ImeAction.Next)` and `KeyboardActions`. `keyboardType` for typed fields.
- Lists: `key` in `LazyColumn` items to keep state stable.
- Search: `LaunchedEffect`, `DisposableEffect`, `collectAsState(`, `rememberSaveable`, `BackHandler`, `popBackStack`, `imePadding`, `safeDrawingPadding`.

## XML views

- `ViewBinding` or `DataBinding` instead of `findViewById`; nulled binding in Fragments.
- `WindowCompat.setDecorFitsSystemWindows(window, false)` plus `ViewCompat.setOnApplyWindowInsetsListener` for edge-to-edge; `android:fitsSystemWindows` is a legacy path.
- Keyboard: `android:windowSoftInputMode="adjustResize"` (or `adjustNothing` with manual insets); `ViewCompat.setOnApplyWindowInsetsListener` with `WindowInsetsCompat.Type.ime()`.
- Dismiss keyboard: `InputMethodManager.hideSoftInputFromWindow` with the focused view's window token; `android:imeOptions`, `android:inputType`, `android:autofillHints`.
- Back: `OnBackPressedDispatcher` callbacks; `onBackPressed()` is deprecated.
- RecyclerView: `DiffUtil` for updates; `ViewHolder` recycling; no network calls in `onBindViewHolder`.
- Search: `findViewById`, `onBackPressed`, `windowSoftInputMode`, `setOnApplyWindowInsetsListener`, `inputType`.

## Manifest (`AndroidManifest.xml`)

- `android:exported`: required on components with intent filters (targetSdk 31+). Exported components without permission checks are a risk; review each.
- `android:allowBackup`: `false` or backup rules (`android:dataExtractionRules` for Android 12+, `android:fullBackupContent`) excluding tokens and databases.
- `android:usesCleartextTraffic="false"` or `android:networkSecurityConfig` with cleartext disabled for production domains.
- `android:debuggable` must not be true in release (set by build type, not hand-edited).
- `<uses-permission>`: remove unused permissions. Runtime-permission dangerous permissions (`CAMERA`, `ACCESS_FINE_LOCATION`, `READ_MEDIA_IMAGES`, `POST_NOTIFICATIONS` on Android 13+) require runtime requests with rationale handling. Check `ActivityResultContracts.RequestPermission`.
- `<queries>`: package visibility for `Intent` resolution and `PackageManager` lookups on Android 11+.
- Intent filters for App Links: `android:autoVerify="true"`, `https` scheme, host. `assetlinks.json` must match package and signing certificate.
- `FileProvider` (`androidx.core.content.FileProvider`) with `android:exported="false"` and `grantUriPermissions="true"`; paths limited in `res/xml/file_paths.xml`.
- `android:taskAffinity`, `launchMode` changes need justification.
- Services: foreground services need `FOREGROUND_SERVICE` permission and a `foregroundServiceType` on Android 14+.
- `android:networkSecurityConfig` file: `<base-config cleartextTrafficPermitted="false">`; `<trust-anchors>` must not add user CAs in release unless intended.

## Gradle

- `build.gradle(.kts)`: `namespace`, `compileSdk`, `minSdk`, `targetSdk`, `versionCode`, `versionName`. Verify `targetSdk` against the current Play requirement.
- Signing: `signingConfigs` read from `keystore.properties` or environment variables outside the repo. Release must not use the debug keystore. `*.jks` and `*.keystore` must not be committed.
- `buildTypes.release`: `isMinifyEnabled = true`, `isShrinkResources = true`, `proguardFiles(...)`. Verify R8 keep rules do not disable obfuscation broadly (`-keep class **` is a finding).
- `buildFeatures.buildConfig`: `BuildConfig` values are compiled into the APK; not secret.
- Version catalog (`libs.versions.toml`): pin versions; dynamic versions (`+`) are a supply-chain finding.
- `gradle.properties`: no credentials. `org.gradle.jvmargs` etc. are fine.
- `google-services.json`: not secret by design, but its API keys must be restricted in the Google Cloud console; flag committed server keys, not client keys.
- Flavors: `productFlavors` with `applicationIdSuffix` for dev builds; prod must not point to dev backends.

## Storage and secrets

- Secrets: `EncryptedSharedPreferences` (Jetpack Security, deprecated in newer releases; verify current guidance) or Android Keystore-backed keys with `KeyGenParameterSpec`; `DataStore` with encryption wrapper for structured data.
- Plain `SharedPreferences` is not encrypted; not for tokens or PII.
- Room databases with sensitive data: SQLCipher or field-level encryption. Excluding the database from backup needs `data_extraction_rules`.
- `getExternalFilesDir` and shared storage are readable by other apps depending on permissions; do not store secrets there.
- Logout must clear tokens, databases and caches; check `clearAllTables` and `deleteSharedPreferences`.
- Search: `SharedPreferences`, `EncryptedSharedPreferences`, `MasterKey`, `KeyGenParameterSpec`, `getExternalStorageDirectory`, `Log.d`.

## Networking

- OkHttp/Retrofit: `connectTimeout`, `readTimeout`, `writeTimeout`, `callTimeout` on `OkHttpClient`. Defaults are 10 seconds.
- Ktor: `HttpTimeout` plugin. Verify the configured plugin.
- Cancellation: coroutine-based calls cancel with the scope; `Call.cancel()` for callback-style OkHttp.
- TLS: default trust is correct; custom `TrustManager` that accepts all certificates is a critical finding. Certificate pinning via `CertificatePinner` or network security config `<pin-set>` with backup pins is a valid equivalent.
- WebView: `setJavaScriptEnabled` only when needed; `addJavascriptInterface` exposes Java methods to page content (flag when loading untrusted URLs); `WebView.setWebContentsDebuggingEnabled(false)` in release; `setAllowFileAccess(false)` unless required.
- Search: `connectTimeout`, `TrustManager`, `CertificatePinner`, `addJavascriptInterface`, `setJavaScriptEnabled`, `setWebContentsDebuggingEnabled`, `cleartextTrafficPermitted`.

## Permissions and privacy

- Check permission state before use and handle denial and "don't ask again" (`shouldShowRequestPermissionRationale`).
- Location: `ACCESS_COARSE_LOCATION` vs `ACCESS_FINE_LOCATION`; background location needs separate justification and disclosure.
- Notifications: `POST_NOTIFICATIONS` runtime request on Android 13+; channels created before posting (`NotificationChannel`).
- Photo picker (`ActivityResultContracts.PickVisualMedia`) avoids broad media permissions.
- Advertising ID: `com.google.android.gms.permission.AD_ID` declared when the SDK requires it; verify against Play policies.
- Data safety declarations are out of scope; code that collects data must match what the app discloses in the store listing.

## Deep links

- App Links: intent filter with `android:autoVerify="true"`, `https` scheme, host and paths; verify `/.well-known/assetlinks.json`.
- Handle the link in `onCreate` and `onNewIntent` (for `singleTop`/`singleTask`). Validate all parameters before navigation or actions.
- Custom schemes are not verified; never trust them for authentication.
- Compose Navigation: `navDeepLink` for routes; avoid deep links bypassing auth screens.
- Search: `autoVerify`, `onNewIntent`, `getIntent().data`, `navDeepLink`, `intent-filter`.

## Purchases and notifications

- Google Play Billing (`BillingClient`): call `acknowledgePurchase` or `consumeAsync` within 3 days; verify purchases on the server (`purchaseToken`).
- RevenueCat: `Purchases.configure` once; entitlement checks server-verified for paid features.
- FCM: `FirebaseMessagingService.onNewToken` for token refresh; do not log tokens; handle `onMessageReceived` with notification channels.

## Background work

- `WorkManager` for deferrable work with constraints; `setExpedited` for user-visible urgency.
- Foreground services need a visible notification and `foregroundServiceType` on Android 14+; check the type matches the work.
- `AlarmManager` exact alarms need `SCHEDULE_EXACT_ALARM` or `USE_EXACT_ALARM` justification.
- Avoid `Thread`/`Handler` for long work tied to an Activity; use coroutines or WorkManager.

## Error handling and crash reporting

- `Thread.setDefaultUncaughtExceptionHandler` runs on the crashing thread; calling the previous handler after reporting preserves system crash behavior.
- Crash reporters (Crashlytics, Sentry) install their own handlers; verify they are not overridden.
- Coroutine exceptions: `CoroutineExceptionHandler` on root scopes; `supervisorScope` for independent children.
- Findings: `catch (e: Throwable) {}`, exception messages with tokens or PII sent to reporters, `printStackTrace` in release.

## Release configuration

- Build: `./gradlew bundleRelease` (AAB). Obfuscation via R8 (`isMinifyEnabled`); keep rules in `proguard-rules.pro` must not preserve application classes broadly.
- Mapping file (`mapping.txt`) uploaded to the crash reporter; not committed.
- Debug-only code gated with `BuildConfig.DEBUG`; debug menus and test accounts must not ship.
- Verify `android:debuggable` is false and `WebView` remote debugging is off in release.
- Play upload and console settings are out of scope for audits; the modification policy forbids automated store actions.

## Common false positives

- `lateinit var` assigned in `onCreate` and read later is normal.
- `runBlocking` in unit tests is fine.
- `!!` on values proven non-null by a prior check in the same function.
- `android:exported="false"` components need no permission check.
- `EncryptedSharedPreferences` deprecation is a maintenance note, not a vulnerability.
- `Log.d` with non-sensitive data is not a finding.

## Common valid equivalents (do not report)

- `repeatOnLifecycle` or `collectAsStateWithLifecycle` in place of manual observer removal.
- `ViewModel` holding listeners that are removed in `onCleared`.
- Predictive back handled through a shared `OnBackPressedCallback` helper.
- Permission request logic centralised in a helper rather than each screen.
- Certificate pinning in network security config instead of `CertificatePinner`.
