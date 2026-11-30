# google-play-permissions-and-deception: rule instructions

Generated from the rule registry. Do not edit by hand.

## GPL-PRM-001 SMS and Call Log permissions only for default handlers
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App declares SMS or call log permissions
Intent: Apps may declare these permissions only as the default SMS, Phone or Assistant handler and must submit a declaration.
Checks:
  - Search the manifest for SMS and call-log permissions including placeholders.
  - Declaration form status is manual.
Mode: ai-assisted. Look in: all AndroidManifest.xml files including flavor, build-type and library manifests | READ_SMS, SEND_SMS, RECEIVE_SMS, RECEIVE_MMS, RECEIVE_WAP_PUSH, READ_CALL_LOG, WRITE_CALL_LOG, PROCESS_OUTGOING_CALLS, ANSWER_PHONE_CALLS | RoleManager, ROLE_SMS, ROLE_DIALER, ROLE_ASSISTANT
FAIL when:
  - SMS or call-log permission declared while the app never requests the default-handler role
PASS/ACCEPT when:
  - Permissions appear only where the app holds the matching default-handler role
  - Permission present only in an unshipped flavor (source false-positive indicator)
  - Permission used by the app while it holds the matching default-handler role
Human evidence needed: Play Console: sensitive permissions declaration for SMS and call log (App content; verify menu path). The declaration form page was not reachable when the rule was written, so confirm the location and record the submitted status.
Exceptions:
  - None beyond handler exceptions.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-001`

## GPL-PRM-002 Background location limited to core features with declaration
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App requests background location
Intent: Background location is allowed only for user-benefiting features central to core functionality, with a Console declaration.
Checks:
  - Find ACCESS_BACKGROUND_LOCATION and the feature that needs it.
Mode: ai-assisted. Look in: ACCESS_BACKGROUND_LOCATION in merged manifests | requestBackgroundLocation, allowsBackgroundLocationUpdates, UIBackgroundModes location | geofence and background location-tracking code
FAIL when:
  - Background location used for ads, analytics or a non-core feature
  - Background location declared without a feature that needs it
PASS/ACCEPT when:
  - Background location is tied to a core, user-benefiting feature with a declaration
  - Foreground service tied to a user-started action (source false-positive indicator)
Human evidence needed: Play Console: background location declaration answers (sensitive permissions; verify menu path) and any demo material requested for the declaration.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-002`

## GPL-PRM-003 Location requested at minimum scope
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App requests location
Intent: Request coarse over fine and foreground over background; never request location solely for ads or analytics.
Checks:
  - Check requested location permissions and their callers.
Mode: ai-assisted. Look in: ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION in manifests | requestPermissions and permission request code for location | Geolocator, FusedLocationProviderClient, CLLocationManager, requestLocationUpdates | location calls made from ad or analytics code
FAIL when:
  - Fine location requested where coarse meets the need
  - Location requested only for ads or analytics
PASS/ACCEPT when:
  - Location scope is the minimum each feature needs
  - Features that need precise location
Exceptions:
  - Features needing precise location.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-003`

## GPL-PRM-004 All files access only when intents are insufficient
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App declares MANAGE_EXTERNAL_STORAGE
Intent: MANAGE_EXTERNAL_STORAGE for apps targeting API 30+ requires that Storage Access Framework or intents be insufficient, plus a declaration.
Checks:
  - Find the permission and compare with file access patterns.
Mode: ai-assisted. Look in: MANAGE_EXTERNAL_STORAGE in manifests | Environment.isExternalStorageManager, ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION | file access code: java.io.File, FileProvider, DocumentFile, ACTION_OPEN_DOCUMENT, ACTION_OPEN_DOCUMENT_TREE
FAIL when:
  - Broad file access where Storage Access Framework or intents would suffice
  - Permission declared with no declaration in Play Console
PASS/ACCEPT when:
  - Narrow access through SAF or intents, or core purpose is file management with a declaration
  - File manager or backup app with a declaration (source exception)
Human evidence needed: Play Console: All files access permission declaration (sensitive permissions; verify menu path). Supply the submitted declaration.
Exceptions:
  - File managers and backup apps with declaration.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-004`

## GPL-PRM-005 QUERY_ALL_PACKAGES restricted to app-interoperability apps
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App declares QUERY_ALL_PACKAGES
Intent: The permission is allowed only when core purpose is launching, searching or interoperating with other apps and no targeted visibility works.
Checks:
  - Find the permission and replace candidates via queries elements.
Mode: ai-assisted. Look in: QUERY_ALL_PACKAGES in manifests | <queries> elements in AndroidManifest.xml | getInstalledPackages, getInstalledApplications, queryIntentActivities calls
FAIL when:
  - QUERY_ALL_PACKAGES declared while targeted <queries> would meet the need
PASS/ACCEPT when:
  - Targeted queries are used, or core purpose is launching, searching or interoperating with apps and a declaration exists
  - Launcher, security or device-management app with core purpose that needs all packages (source exceptions)
Exceptions:
  - Launchers, security and device-management apps.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-005`

## GPL-PRM-006 Photo and video permissions only when pickers are insufficient
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App requests access to photos or videos
Intent: Apps targeting API 33+ may request READ_MEDIA_IMAGES or READ_MEDIA_VIDEO only if the photo picker is insufficient for core functionality.
Checks:
  - Find the permissions and whether a picker is used.
Mode: ai-assisted. Look in: READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, READ_EXTERNAL_STORAGE in manifests | PickVisualMedia, Photo Picker, image_picker, file_picker, PHPickerViewController | targetSdkValue in build.gradle
FAIL when:
  - Broad media permission used where the picker suffices
PASS/ACCEPT when:
  - Picker is used, or the permission is justified by a need the picker cannot meet
  - Gallery and photo-editing apps with a justified need (source exception)
Exceptions:
  - Gallery and editing apps.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-006`

## GPL-PRM-007 Accessibility API used within permitted purposes
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App uses an accessibility service
Intent: The API may not change settings, block uninstalling, bypass privacy controls or drive autonomous actions; isAccessibilityTool is for disability support only.
Checks:
  - Inspect services, flags and behaviors; declaration and demo video are manual.
Mode: ai-assisted. Look in: AccessibilityService subclasses and accessibility_service_config XML | isAccessibilityTool flag | performGlobalAction, dispatchGesture, canPerformGestures, AccessibilityNodeInfo reads | BIND_ACCESSIBILITY_SERVICE in manifest
FAIL when:
  - Service changes system settings or blocks uninstall
  - isAccessibilityTool set by an app that is not assistive technology
  - Service performs actions without user control
PASS/ACCEPT when:
  - Service use is limited to its disclosed purpose and to assistive functions where isAccessibilityTool is set
  - Assistive-technology app that supports people with disabilities
Human evidence needed: Play Console: Accessibility API declaration (sensitive permissions; verify menu path) and any demo video the review requests. The declaration and video are not visible from source.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-007`

## GPL-PRM-008 VpnService used only for permitted VPN purposes with encryption
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App uses VpnService
Intent: VpnService requires VPN core functionality or a listed exception, disclosure and consent for data collection, and encryption to the tunnel endpoint.
Checks:
  - Inspect service use and tunnel encryption.
Mode: ai-assisted. Look in: VpnService subclasses and BIND_VPN_SERVICE in manifest | VpnService.Builder calls, protect(), tun interfaces | tunnel endpoint URLs and encryption settings
FAIL when:
  - VPN used for ads or data collection without disclosure and consent
  - Traffic to the tunnel endpoint is unencrypted
PASS/ACCEPT when:
  - VPN is the core purpose and the tunnel is encrypted
  - Exceptions listed in the source rule
Exceptions:
  - Listed exceptions.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-008`

## GPL-PRM-009 Exact alarm permission matched to app type
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App schedules exact alarms
Intent: USE_EXACT_ALARM is restricted to alarm, timer and calendar-notification apps; others use SCHEDULE_EXACT_ALARM with user grant.
Checks:
  - Check which permission is declared and the app category.
Mode: ai-assisted. Look in: USE_EXACT_ALARM and SCHEDULE_EXACT_ALARM in manifests | setExactAndAllowWhileIdle, setAlarmClock, canScheduleExactAlarms, AlarmManager calls
FAIL when:
  - USE_EXACT_ALARM declared by an app outside the alarm, timer and calendar categories
PASS/ACCEPT when:
  - Permission matches the category, or SCHEDULE_EXACT_ALARM is used with a user grant
  - Alarm, timer or calendar-notification app declaring USE_EXACT_ALARM
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-009`

## GPL-PRM-010 Full-screen intent used only for alarms and calls
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App posts full-screen notifications
Intent: On Android 14+ auto-grant is for alarm or call apps; others must request permission and explain, and must not use it for ads.
Checks:
  - Find the permission and notification usage.
Mode: ai-assisted. Look in: USE_FULL_SCREEN_INTENT in manifests | setFullScreenIntent, canUseFullScreenIntent calls | notification channels and content that uses full-screen intents
FAIL when:
  - Full-screen intent used for ads
  - Full-screen intent for non-alarm, non-call content without a user grant
PASS/ACCEPT when:
  - Use is limited to eligible functions or the user has granted the permission
  - Alarm or incoming-call notifications
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-PRM-010`

## GPL-DEC-001 Store metadata does not misrepresent functionality
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: Store listing makes functional claims
Intent: Title, icon, description and screenshots must accurately reflect functionality; no impossible claims.
Checks:
  - Compare listing claims with features.
Mode: manual. Look in: fastlane/metadata or other listing text in the repository, if present | strings.xml and in-app feature copy | screenshots in the repository, if present
FAIL when:
  - Listing claims a feature that has no implementation
  - Screenshots show features or content the app does not have
PASS/ACCEPT when:
  - Each functional claim maps to implemented behavior
  - Generic marketing wording that makes no functional claim
Human evidence needed: Play Console: Main store listing (title, short description, full description, screenshots, feature graphic; verify menu path under Grow or Store presence). Supply the published text and screenshot set and list any claim that could not be reproduced in the app.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-001`

## GPL-DEC-002 Device settings changed only with consent and reversibly
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App changes device settings outside the app
Intent: Apps may not change device settings outside the app without knowledge and consent; changes must be reversible.
Checks:
  - Find settings writes and the consent path.
Mode: ai-assisted. Look in: Settings.System.putInt, Settings.Secure.putString, Settings.Global | WRITE_SETTINGS, WRITE_SECURE_SETTINGS permissions | Intent with Settings.ACTION_ prefixes | launcher, default app or wallpaper setters
FAIL when:
  - Settings are written silently or without consent
  - No way to revert a device setting change
PASS/ACCEPT when:
  - Each write follows explicit user action and a revert control exists
  - Settings change that the user confirms in a system settings screen opened by the app
  - Changes the user made from a launcher setting they chose
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-002`

## GPL-DEC-003 No hidden, dormant or undocumented features
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App has feature flags or remote config
Intent: Apps must not contain hidden or undocumented features or obfuscate code to conceal violations.
Checks:
  - Search flag-gated and dormant code paths.
Mode: ai-assisted. Look in: feature flag and remote config keys: FeatureFlag, remoteConfig, getBoolean, LaunchDarkly, Firebase Remote Config | debug or hidden menus, secret gestures, BuildConfig.DEBUG branches | undocumented or unlisted endpoints
FAIL when:
  - Release build contains a reachable undocumented feature
  - Hidden or dormant feature is activated remotely and is not documented
PASS/ACCEPT when:
  - Gated features are documented, or the gated code is debug-only
  - Debug-only tooling compiled out of release builds
  - Staged rollout of a documented feature
Exceptions:
  - Code obfuscation for IP protection.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-003`

## GPL-DEC-004 No download and execution of feature-adding code
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App loads code or scripts at runtime
Intent: Apps may not dynamically download and execute code that adds features absent during review.
Checks:
  - Search DexClassLoader, remote scripting and code push; flag for human review.
Mode: ai-assisted. Look in: DexClassLoader, PathClassLoader, InMemoryDexClassLoader, System.load, dlopen | downloaded JAR, DEX or native library handling | evaluateJavascript and remote script loading in WebViews | remote config fields that carry code
FAIL when:
  - Downloaded DEX, JAR or native code adds features
  - Remote script adds new functions to the app
PASS/ACCEPT when:
  - No dynamic code loading, or loading is limited to content data
  - Sandboxed JavaScript in a WebView that renders content (source exception)
  - Config values that toggle features already present in the reviewed build
Exceptions:
  - Sandboxed JS in webviews for content.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-004`

## GPL-DEC-005 No review-environment detection
critical | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App contains emulator or environment checks
Intent: Apps must behave identically for reviewers and users and not detect review environments to hide features.
Checks:
  - Search emulator, device-farm and region checks that alter behavior.
Mode: ai-assisted. Look in: Build.FINGERPRINT, Build.MODEL, Build.PRODUCT, Build.HARDWARE checks | generic, goldfish, ranchu, sdk_gphone, emulator, testlab identifiers | device farm or test lab detection | ro.kernel.qemu system property reads
FAIL when:
  - Environment check hides or enables features
  - Behavior differs when run on a test lab or emulator
PASS/ACCEPT when:
  - Environment checks only gate fraud actions and behavior is otherwise identical
  - Anti-fraud emulator detection that blocks only fraud-sensitive actions (source exception)
Exceptions:
  - Anti-fraud emulator detection that does not hide features.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-005`

## GPL-DEC-006 Additional asset downloads prompt users and show size
low | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App downloads additional assets after install
Intent: Apps that download additional assets must prompt and disclose size first.
Checks:
  - Locate asset downloads and prompts.
Mode: ai-assisted. Look in: DownloadManager, OkHttp or Retrofit calls that fetch files | asset pack and on-demand delivery code | download progress or consent dialogs
FAIL when:
  - Large download starts without a prompt
  - Prompt does not show the size
PASS/ACCEPT when:
  - Prompt with size precedes each large download
  - Small assets below the threshold the rule treats as small (source exception)
Exceptions:
  - Small assets.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-006`

## GPL-DEC-007 Reviewer sign-in details provided
medium | mandatory | fix risk moderate | autofix none | requires: mobileApp, userAuthentication | confirm: Core functionality requires sign-in
Intent: If access depends on credentials or other authentication, provide reviewer details in App access.
Checks:
  - Check the App content declaration.
Mode: manual. Look in: login and sign-in screens and routes | first screens reachable without login | seed or fixture scripts and README files with test accounts
FAIL when:
  - Sign-in required and no working reviewer credentials in the App access declaration
  - Credentials in the repository or the declaration do not work
PASS/ACCEPT when:
  - Working reviewer credentials are declared for each restricted area
  - App whose core functionality is available without sign-in
Human evidence needed: Play Console: App access declaration under App content (verify menu path). Supply whether access is restricted, the reviewer username and password as entered, and a test sign-in result on the current release. Do not write credentials into the repository.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-007`

## GPL-DEC-008 Content rating questionnaire completed
high | mandatory | fix risk moderate | autofix none | requires: mobileApp | confirm: App is published on Google Play
Intent: Complete the rating questionnaire for each app; unrated apps may be removed.
Checks:
  - Confirm the rating exists.
Mode: manual. Look in: app content features that affect the rating: user-generated content, chat, ads, purchases, violence or gambling terms in content
FAIL when:
  - No content rating assigned
  - Features added since the questionnaire that its answers do not cover
PASS/ACCEPT when:
  - Content rating assigned and its answers match current features
  - Rating completed for the app and applied to the current release
Human evidence needed: Play Console: the content rating questionnaire result for the app (App content, Content rating; verify menu path). Supply the assigned rating, the completion date, and the answers on user-generated content, ads and purchases.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain GPL-DEC-008`
