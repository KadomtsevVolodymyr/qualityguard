# mob-permissions-process-death: rule instructions

Generated from the rule registry. Do not edit by hand.

## MOB-PLT-001 Permission requested at point of use
high | conditional | fix risk moderate | autofix none | requires: runtimePermissions
Intent: Improve grant rates and trust.
Checks:
  - Check permissions are requested when the feature is first used with rationale.
Mode: ai-assisted. Look in: Permission request calls (identifiers: requestPermissions, requestPermission, ActivityResultContracts.RequestPermission, Permission.camera.request, Permission.notification.request, permission_handler, requestWhenInUseAuthorization, requestAlwaysAuthorization, AVCaptureDevice.requestAccess, PHPhotoLibrary.requestAuthorization, UNUserNotificationCenter.requestAuthorization, requestAuthorization, getUserMedia) | App startup code (main, initState, App.init, Application.onCreate, application(_:didFinishLaunchingWithOptions:), splash screens)
FAIL when:
  - Camera, location, photos or notification permission requested in app startup for a feature the user has not opened
  - Multiple permissions requested together on first launch with no context
PASS/ACCEPT when:
  - Request triggered by the feature entry point
  - Rationale shown before the system prompt on repeat requests
  - Request in a tap handler for the feature that needs it
  - Core-function permission requested at first launch with a documented reason in the product spec
  - Rationale screen shown before the system prompt
Exceptions:
  - Core-function permissions.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-001`

## MOB-PLT-002 Permission denial handled gracefully
high | conditional | fix risk moderate | autofix none | requires: runtimePermissions
Intent: Avoid crashes and dead ends.
Checks:
  - Check denied and permanently denied states disable the feature with guidance.
Mode: ai-assisted. Look in: Permission result handling (identifiers: isGranted, isDenied, isPermanentlyDenied, permanentlyDenied, shouldShowRequestPermissionRationale, PermissionStatus, authorizationStatus, .denied, .restricted, openAppSettings, ACTION_APPLICATION_DETAILS_SETTINGS, UIApplication.openSettingsURLString)
FAIL when:
  - Only the granted branch is coded and the result is ignored otherwise
  - Null or force unwrap on the result object
  - Permanently denied state re-requests on each screen open
PASS/ACCEPT when:
  - Each non-granted state disables the feature and shows guidance
  - Settings link offered for permanently denied
  - Shared permission helper that handles all states and is used by the call site
  - Feature that is disabled entirely when the permission is absent, with a message
Exceptions:
  - Permissions required for the whole app by design.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-002`

## MOB-PLT-003 Permission revoked while running handled
medium | recommendation | fix risk low | autofix none | requires: runtimePermissions
Intent: Handle settings changes.
Checks:
  - Check permission is re-checked on resume and before use.
Mode: ai-assisted. Look in: Cached permission flags (identifiers: hasPermission, permissionGranted, isAuthorized, _granted, bool granted in state) | Lifecycle hooks (AppLifecycleState.resumed, onResume, scenePhase, didBecomeActive, WidgetsBindingObserver)
FAIL when:
  - Boolean set once at startup and never updated
  - Camera or location started without checking the status after a long background period
PASS/ACCEPT when:
  - Status re-read on use or on resume
  - Revoked state produces a prompt or message, not a crash
  - Status checked immediately before every use
  - Install-time-only permissions that cannot be revoked at runtime
Runtime check: Grant the permission, background the app, revoke it in Settings, return and open the feature. Expect a permission message or prompt, not a crash.
Exceptions:
  - Install-time-only permissions.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-003`

## MOB-PLT-004 Only needed permissions declared
medium | recommendation | fix risk low | autofix none | requires: mobileApp
Intent: Reduce review risk and trust cost.
Checks:
  - Check manifests and plists declare only permissions actually used.
Mode: ai-assisted. Look in: android/app/src/main/AndroidManifest.xml and the merged manifest (uses-permission, uses-feature) | iOS Info.plist usage keys and entitlements | Flutter pubspec.yaml plugins, React Native and Expo app config plugins
FAIL when:
  - Permission declared with no code path that needs it
  - Sensitive permission such as location or contacts declared but never used
PASS/ACCEPT when:
  - Each declared permission maps to a used API
  - Unused permissions removed from manifest and plist
  - Permission required by a bundled library that documents the need
  - Permission used indirectly through a platform feature the app uses
Exceptions:
  - Library-required permissions reviewed.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-004`

## MOB-PLT-005 Usage description strings explain purpose
high | conditional | fix risk moderate | autofix none | requires: runtimePermissions
Intent: Meet App Store requirements.
Checks:
  - Check each iOS usage description is specific and present.
Mode: ai-assisted. Look in: ios/Runner/Info.plist and app Info.plist (NS*UsageDescription keys: NSCameraUsageDescription, NSMicrophoneUsageDescription, NSPhotoLibraryUsageDescription, NSLocationWhenInUseUsageDescription, NSLocationAlwaysAndWhenInUseUsageDescription, NSContactsUsageDescription, NSCalendarsUsageDescription, NSFaceIDUsageDescription, NSBluetoothAlwaysUsageDescription) | Code calling the matching API (AVCaptureSession, PHPhotoLibrary, CLLocationManager, CNContactStore, EKEventStore, LAContext, CBCentralManager)
FAIL when:
  - API that needs access is called with no matching usage key
  - Usage string empty or generic
  - Usage string describes a different feature
PASS/ACCEPT when:
  - Each used API has a specific usage string
  - Strings describe the user-visible purpose
  - Key provided by a plugin's Info.plist merged at build time
  - Usage string localized through InfoPlist.strings
Exceptions:
  - Unused APIs.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-005`

## MOB-PLT-006 Process death state restored
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Prevent lost state after background kill.
Checks:
  - Check essential UI state is saved with saved-state or restoration APIs.
Mode: runtime. Look in: Android: SavedStateHandle, onSaveInstanceState, rememberSaveable, ViewModel, Bundle, savedInstanceState | iOS: encodeRestorableState, decodeRestorableState, NSUserActivity, stateRestorationActivity, restorationIdentifier | Flutter: RestorationMixin, restorationId, RestorableInt; React Native and Expo: AsyncStorage or stored navigation state
FAIL when:
  - Form input held only in widget or view memory with no save or restore
  - Restored navigation opens the initial screen after process death
PASS/ACCEPT when:
  - Essential input saved and restored after process death
  - Navigation position restored
  - Stateless screens
  - State kept in a persisted store restored at launch
  - Framework restoration that covers the screen
Runtime check: Fill a form partially and navigate to another app. Kill the app (Android: enable 'Don't keep activities' or adb shell am kill; iOS: terminate from the app switcher after a memory warning or with Xcode). Relaunch and confirm the same screen and input values.
Exceptions:
  - Stateless screens.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-006`

## MOB-PLT-007 Activity recreation on configuration change safe
medium | recommendation | fix risk low | autofix none | requires: mobileApp
Intent: Avoid lost state on rotation.
Checks:
  - Check configuration changes do not reset forms or restart requests.
Mode: runtime. Look in: AndroidManifest.xml android:configChanges attributes on Activity | Activity onCreate and fragment code that starts network calls or sets up form state (identifiers: onCreate, savedInstanceState, ViewModel, viewModels(), lifecycleScope.launch)
FAIL when:
  - Request started in onCreate with no ViewModel, restarted and results lost on rotation
  - configChanges suppresses screenSize while state is held in views
  - Form values cleared after rotation
PASS/ACCEPT when:
  - State survives rotation via ViewModel or saved state
  - Requests owned by ViewModel scope
  - Orientation locked for the screen (documented)
  - configChanges handled by a documented callback with state kept in a ViewModel
  - Compose screens that keep state through rememberSaveable
Runtime check: Rotate the device while a form has input and while a request is in progress. Expect the input and request result to remain.
Exceptions:
  - Locked orientation screens.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-007`

## MOB-PLT-008 Background work uses platform schedulers
medium | recommendation | fix risk low | autofix none | requires: mobileApp | confirm: The app performs work such as upload, sync or download that must continue after the app goes to background
Intent: Survive process limits and save battery.
Checks:
  - Check long work uses WorkManager or BGTaskScheduler.
Mode: ai-assisted. Look in: Background or long-running work (identifiers: Timer.periodic, Isolate.spawn, Thread(, GlobalScope.launch, DispatchQueue.global, asyncAfter, BGTaskScheduler, WorkManager, OneTimeWorkRequest, PeriodicWorkRequest, workmanager, background_fetch) | Sync and upload code
FAIL when:
  - Timer or thread expected to complete a sync after the app backgrounds
  - Upload with no platform background mechanism and no resume
PASS/ACCEPT when:
  - Long work scheduled with WorkManager or BGTaskScheduler and network constraints
  - Background session used for transfers
  - Foreground-only work that ends when the user leaves the screen (documented)
  - Work performed through a platform background session (URLSession background configuration, Android DownloadManager)
Exceptions:
  - Foreground-only tasks.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-008`

## MOB-PLT-009 Foreground services declared with type
medium | recommendation | fix risk low | autofix none | requires: mobileApp | confirm: The app starts a foreground service on Android
Intent: Meet Android 14 rules.
Checks:
  - Check foreground services declare type and permission.
Mode: ai-assisted. Look in: android/app/src/main/AndroidManifest.xml (service entries with android:foregroundServiceType, FOREGROUND_SERVICE and FOREGROUND_SERVICE_<TYPE> permissions) | Service code (startForeground, ContextCompat.startForegroundService, setForeground, FOREGROUND_SERVICE_TYPE_)
FAIL when:
  - Foreground service without android:foregroundServiceType
  - Type declared without the matching permission
  - startForeground called long after start
PASS/ACCEPT when:
  - Declared type matches the work and its permission is present
  - startForeground called immediately
  - No foreground services in the app
  - Plugin-provided service whose manifest entry declares the type
Exceptions:
  - No foreground services.
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-009`

## MOB-PLT-010 Location access minimal and justified
medium | recommendation | fix risk low | autofix none | requires: locationData
Intent: Respect privacy.
Checks:
  - Check precise or background location is requested only when needed.
Mode: ai-assisted. Look in: Location requests (identifiers: requestLocation, LocationRequest, Priority.PRIORITY_HIGH_ACCURACY, FusedLocationProvider, desiredAccuracy, distanceFilter, allowsBackgroundLocationUpdates, requestAlwaysAuthorization, ACCESS_BACKGROUND_LOCATION, ACCESS_FINE_LOCATION, geolocator LocationSettings, navigator.geolocation)
FAIL when:
  - Background location enabled for a feature that works in foreground
  - High accuracy polling on a timer for a one-time need
  - Always authorization requested with no background feature
PASS/ACCEPT when:
  - Accuracy level and background use match the feature
  - One-time location requests for one-time needs
  - Navigation or fitness tracking that needs precise and continuous location
  - Approximate location used for regional content
Exceptions:
  - Navigation apps.
  - Navigation apps and fitness tracking that need continuous precise location
Full procedure and acceptance criteria: `qualityguard rules explain MOB-PLT-010`

## CNS-PRM-001 Permission requests follow one flow across entry points
medium | conditional | fix risk low | autofix none | requires: runtimePermissions
Intent: The same permission asked differently from different screens, with repeated prompts or a settings link on only one path, confuses users and can leave a dead button.
Checks:
  - List every place the same permission is requested: camera, photos, location, contacts, notifications, microphone
  - Compare rationale text, whether the prompt is shown again after denial, and whether a settings link is offered
  - Check permanently denied state is handled the same way on each path
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx}" | Identifiers: requestPermissions, Permission.camera.request, permission_handler, ActivityResultContracts, requestWhenInUseAuthorization, AVCaptureDevice.requestAccess, PHPhotoLibrary.requestAuthorization, shouldShowRequestPermissionRationale
FAIL when:
  - Photo picker from the profile opens settings after denial, but from chat it re-triggers a system prompt that the OS no longer shows, so the button does nothing
  - Location is explained on onboarding, but the first map request has no explanation and the denial branch leads nowhere
PASS/ACCEPT when:
  - Every entry point uses the same rationale and reaches a working path after denial
  - Shared permission helper with one rationale and denial flow
  - Different scope per path with each scope explained
Exceptions:
  - Entry points that need a narrower scope, such as read-only access, when the difference is shown to the user
Full procedure and acceptance criteria: `qualityguard rules explain CNS-PRM-001`
