# ntf-permission-token-lifecycle: rule instructions

Generated from the rule registry. Do not edit by hand.

## NTF-PRM-001 Permission requested in context
high | conditional | fix risk moderate | autofix none | requires: pushNotifications, runtimePermissions
Intent: Improve opt-in and avoid premature denial.
Checks:
  - Check the notification permission prompt is not shown on first launch before value is explained.
Mode: ai-assisted. Look in: iOS: requestAuthorization(options:), UNUserNotificationCenter.current().requestAuthorization, registerForRemoteNotifications in **/*.swift, AppDelegate.swift | Android: POST_NOTIFICATIONS request, requestPermissions, ActivityResultContracts.RequestPermission in **/*.kt | Flutter: FirebaseMessaging.instance.requestPermission, Permission.notification.request, requestPermissions in lib/**/*.dart | Web or React Native: Notification.requestPermission, messaging().requestPermission in **/*.ts, **/*.tsx
FAIL when:
  - The system notification prompt is requested in app startup or the first screen, with no explanation before it
  - The prompt is requested on launch before the user has used any feature
PASS/ACCEPT when:
  - The prompt is requested only after an explanation or user action in context
  - Prompt triggered after the user taps an explicit enable action
  - Pre-permission screen explaining the benefit, shown before the system prompt
  - Apps where notifications are the core function, listed as an exception
Exceptions:
  - Apps where notifications are the core function.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-001`

## NTF-PRM-002 Android 13 POST_NOTIFICATIONS handled
high | conditional | fix risk moderate | autofix none | requires: pushNotifications, runtimePermissions
Intent: Ensure notifications work on modern Android.
Checks:
  - Check POST_NOTIFICATIONS is declared and requested at runtime for target SDK 33+.
Mode: ai-assisted. Look in: Manifest: android.permission.POST_NOTIFICATIONS in android/app/src/main/AndroidManifest.xml | Build config: targetSdkVersion, compileSdk, targetSdk in android/app/build.gradle(.kts) and gradle.properties | Runtime request: POST_NOTIFICATIONS in **/*.kt, **/*.java, Permission.notification in lib/**/*.dart, permission_handler usage | Notification check: NotificationManagerCompat.areNotificationsEnabled in **/*.kt
FAIL when:
  - Target SDK is 33 or higher and POST_NOTIFICATIONS is not requested at runtime
  - The manifest lacks POST_NOTIFICATIONS while the app shows notifications
PASS/ACCEPT when:
  - Target SDK 33 or higher declares and requests POST_NOTIFICATIONS at runtime
  - Manifest permission declared and a runtime request on Android 13+ via a helper
  - Apps with a target SDK below 33, listed as an exception
  - FirebaseMessaging.requestPermission or messaging().requestPermission, which requests the Android 13 POST_NOTIFICATIONS permission
Exceptions:
  - Apps not targeting 33 or above.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-002`

## NTF-PRM-003 Denied permission has recovery path
medium | recommendation | fix risk low | autofix none | requires: pushNotifications, runtimePermissions
Intent: Avoid dead ends after denial.
Checks:
  - Check the app explains and links to system settings after permanent denial.
Mode: ai-assisted. Look in: Android: shouldShowRequestPermissionRationale, permanently denied state, Settings intent ACTION_APP_NOTIFICATION_SETTINGS in **/*.kt | iOS: getNotificationSettings, authorizationStatus .denied, UIApplication.openSettingsURLString or openNotificationSettingsURLString in **/*.swift | Flutter: openAppSettings, permission_handler denied or permanentlyDenied checks in lib/**/*.dart
FAIL when:
  - After a permanent denial, the app shows nothing that lets the user enable notifications again
  - A denied status is treated as an error loop that prompts repeatedly
PASS/ACCEPT when:
  - A denied permission shows an explanation and a settings link
  - Settings deep link shown with an explanation after a denial
  - Recovery path in an in-app notification settings screen that opens system settings
  - Apps without notification-dependent features, listed as an exception
Exceptions:
  - Apps with no notification-dependent feature.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-003`

## NTF-PRM-004 Notification channels defined
medium | recommendation | fix risk low | autofix none | requires: pushNotifications
Intent: Give users granular control on Android.
Checks:
  - Check channels are created with meaningful names and importance.
Mode: ai-assisted. Look in: Android: NotificationChannel, createNotificationChannel, NotificationChannelGroup, importance settings in **/*.kt, **/*.java | Flutter: AndroidNotificationChannel, createNotificationChannel, channelId in lib/**/*.dart and flutter_local_notifications setup | Push payloads: channel_id or android.notification.channel_id in backend and client code
FAIL when:
  - All notifications post to a single default channel with no user-visible category control
  - Channels are created with empty or generic names and an importance that does not match the content
PASS/ACCEPT when:
  - Each notification category uses a named channel with an importance matching its content
  - One channel per notification category with names and importance levels
  - Apps targeting Android versions below 8 only, listed as an exception
Exceptions:
  - Pre-Android-8 only targets.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-004`

## NTF-PRM-005 Push token registered after login
high | conditional | fix risk moderate | autofix none | requires: pushNotifications, userAuthentication
Intent: Tie tokens to the right user.
Checks:
  - Check the device token is sent to the backend after authentication.
Mode: ai-assisted. Look in: Token acquisition: FirebaseMessaging.instance.getToken, messaging().getToken, registerForRemoteNotifications, didRegisterForRemoteNotificationsWithDeviceToken in **/*.dart, **/*.swift, **/*.kt, **/*.ts | Token upload: calls to endpoints named devices, push-tokens, fcm-tokens, register-device in client code and backend routes | Login handlers: sign-in success, auth state listeners, session creation in the same codebase
FAIL when:
  - The device token is sent without any user association, or before sign-in, so push reaches the wrong account
  - Backend stores tokens with no link to the authenticated user
PASS/ACCEPT when:
  - The token is uploaded after sign-in and stored against the signed-in user
  - Token uploaded after sign-in with the user's identity on the server
  - Anonymous topic-only subscriptions, listed as an exception
Exceptions:
  - Anonymous topic-only push.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-005`

## NTF-PRM-006 Token refresh callback handled
high | conditional | fix risk moderate | autofix none | requires: pushNotifications
Intent: Keep delivery working after token rotation.
Checks:
  - Check onNewToken or APNs token change updates the backend.
Mode: ai-assisted. Look in: Refresh callbacks: onTokenRefresh, FirebaseMessaging.onNewToken, messaging().onTokenRefresh, application(_:didUpdatePushToken) or APNs token change handling in **/*.dart, **/*.kt, **/*.swift, **/*.ts | Upload from callback: the same registration call used after login, invoked from the refresh callback | SDK-managed tokens: topic subscriptions handled by the SDK only
FAIL when:
  - No refresh callback exists, so a rotated token is never sent to the backend
  - The refresh callback updates the local value only and does not reach the server
PASS/ACCEPT when:
  - A refresh callback registers the new token with the backend for the signed-in user
  - Refresh callback that re-runs the registration call for the signed-in user
  - Topic-only apps where the SDK manages subscriptions, listed as an exception
Exceptions:
  - Apps using only topic subscriptions managed by the SDK.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-006`

## NTF-PRM-007 Token removed on logout
high | conditional | fix risk moderate | autofix none | requires: pushNotifications, userAuthentication
Intent: Prevent notifications for signed-out users.
Checks:
  - Check logout unregisters the token or detaches it from the user server-side.
Mode: ai-assisted. Look in: Logout code: signOut, logout, logOut, clearSession, sign out button handlers in **/*.dart, **/*.swift, **/*.kt, **/*.ts, **/*.tsx | Token removal: FirebaseMessaging.instance.deleteToken, messaging().deleteToken, unregister endpoints such as devices/unregister or push-tokens delete in client and backend code | Backend detach: handlers that remove or detach a token from a user on logout
FAIL when:
  - Logout clears the local session but leaves the token attached to the user on the server
  - Another user signing in on the same device can receive the previous user's pushes
PASS/ACCEPT when:
  - Logout detaches or deletes the device token and signed-out devices receive no user-specific push
  - Logout calls an unregister or detach endpoint for the current token
  - Device token deleted on logout
  - Kiosk or shared-device mode documented as an exception
Exceptions:
  - Shared-device kiosk modes documented.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-007`

## NTF-PRM-008 Invalid tokens pruned server-side
medium | recommendation | fix risk low | autofix none | requires: pushNotifications
Intent: Reduce failed sends.
Checks:
  - Check backend removes tokens after unregistered or invalid errors.
Mode: ai-assisted. Look in: Backend send code: FCM send or sendEachForMulticast, APNs send calls with error handling in **/*.ts, **/*.js, **/*.py, **/*.go, **/*.java, **/*.php | Error codes: UNREGISTERED, NotRegistered, InvalidRegistration, BadDeviceToken, Unregistered, HTTP 404 or 410 from APNs or FCM in the same files | Token store: delete or update statements on the tokens table or collection after a failed send
FAIL when:
  - Send errors for unregistered tokens are logged or ignored and the token stays in the store
  - Invalid tokens are retried on every send
PASS/ACCEPT when:
  - Invalid-token responses remove or deactivate the token in persistent storage
  - Failed sends with invalid-token codes trigger deletion of the token record
  - Managed push service that prunes tokens automatically, verified in its configuration
  - Client-only repositories, listed as an exception
Exceptions:
  - Client-only repository audits with no backend.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-008`

## NTF-PRM-009 Notification preferences user-controllable
low | recommendation | fix risk trivial | autofix none | requires: pushNotifications
Intent: Respect user choice by category.
Checks:
  - Check in-app settings let users toggle notification categories.
Mode: ai-assisted. Look in: Settings screens: notification, notifications, push, alerts toggles in **/*.dart, **/*.swift, **/*.kt, **/*.tsx | Topic handling: subscribeToTopic, unsubscribeFromTopic, topics in client code and preference storage | Preference persistence: SharedPreferences, UserDefaults, AsyncStorage or server-side preference endpoints keyed by notification category
FAIL when:
  - A toggle exists but its value is not saved, or it resets on restart
  - A disabled category still produces notifications
PASS/ACCEPT when:
  - Category toggles persist and are enforced for the affected notifications
  - Per-category toggles stored and enforced on send or on display
  - Transactional-only apps listed as an exception
Exceptions:
  - Transactional-only notifications.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-009`

## NTF-PRM-010 Urgent delivery priority used correctly
low | recommendation | fix risk trivial | autofix none | requires: pushNotifications
Intent: Avoid abuse of high priority.
Checks:
  - Check high priority or time-sensitive levels are used only for urgent content.
Mode: ai-assisted. Look in: Priority settings: priority: 'high' or 'normal', apns-priority, PRIORITY_HIGH, Importance.max, setPriority in backend send code and client code | iOS interruption levels: interruptionLevel timeSensitive or critical, relevance score in notification payloads | Message builders: functions that create each notification type and set its priority or level
FAIL when:
  - Marketing or routine digests are sent at high priority or time-sensitive level
  - Every notification type uses the highest priority with no urgency distinction
PASS/ACCEPT when:
  - Priority and interruption level match the urgency of each notification type
  - High priority only on calls, security alerts or time-critical actions
  - Messaging apps listed as an exception
Exceptions:
  - Messaging apps where all messages are urgent.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-PRM-010`

## TPS-RES-005 Push provider unavailability does not block in-app flows
medium | conditional | fix risk low | autofix none | requires: pushNotifications
Intent: Push token registration or the push SDK failing must not block sign-in, onboarding or the main screen.
Checks:
  - Find push token retrieval and registration calls and where they sit in the startup and sign-in sequence
  - Check the sign-in and onboarding flow does not await token registration without a timeout
  - Check a failed registration is retried later and not reported to the user as an error blocking the app
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: getToken, FirebaseMessaging, registerForRemoteNotifications, requestPermission, onesignal, OneSignal.login, expo-notifications getExpoPushTokenAsync
FAIL when:
  - Onboarding waits on a push token that never returns on a restricted network and the Next button stays disabled
  - Sign-in shows 'Could not register device' as a blocking error and the user cannot enter the app
PASS/ACCEPT when:
  - Push failures are retried quietly and never block sign-in or the main screen
  - Registration retried in background
  - Push registration after first screen
Exceptions:
  - Apps where push is a required sign-in step, documented
Full procedure and acceptance criteria: `qualityguard rules explain TPS-RES-005`
