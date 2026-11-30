# ntf-routing-app-states: rule instructions

Generated from the rule registry. Do not edit by hand.

## NTF-RTG-001 Foreground notification display handled
medium | recommendation | fix risk low | autofix none | requires: pushNotifications
Intent: Avoid silently dropped foreground messages.
Checks:
  - Check foreground messages are displayed or handled in-app deliberately.
Mode: ai-assisted. Look in: Foreground handlers: FirebaseMessaging.onMessage in lib/**/*.dart, FirebaseMessagingService onMessageReceived in **/*.kt, userNotificationCenter(_:willPresent:withCompletionHandler:) in **/*.swift | Presentation options: completionHandler options (.banner, .sound), foreground presentation settings | Local display: flutter_local_notifications show, NotificationManagerCompat notify called from foreground handlers
FAIL when:
  - A visible push received in the foreground is dropped with no banner, in-app update or log entry that a user can see
  - The foreground handler is missing, so the platform default hides the notification without a deliberate choice
PASS/ACCEPT when:
  - Foreground messages produce a visible notification or an in-app update
  - Foreground presentation enabled through the platform or framework API
  - Deliberate in-app banner or screen update for the message
  - Silent data messages listed as an exception
Exceptions:
  - Silent data messages.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-001`

## NTF-RTG-002 Background tap opens target screen
high | conditional | fix risk moderate | autofix none | requires: pushNotifications
Intent: Route users to relevant content.
Checks:
  - Check tapping a notification in background navigates to the intended destination.
Mode: runtime. Look in: Tap handlers: FirebaseMessaging.onMessageOpenedApp, userNotificationCenter(_:didReceive:withCompletionHandler:), Notification tap listeners in lib/**/*.dart, **/*.swift, **/*.kt | Routing: route or deep-link parsing from the payload data (route, screen, id) in the same handlers | Native intents: PendingIntent contentIntent with extras in **/*.kt
FAIL when:
  - Tapping a background notification opens the app home screen instead of the payload's destination
  - The tap handler is not registered, so the app is only opened
PASS/ACCEPT when:
  - A background tap opens the intended screen with the payload data
  - Tap handler that routes using the payload destination and IDs
  - Notifications with no destination, listed as an exception
Runtime check: Send a test notification with a known destination and payload ID to a device with the app in the background. Tap it and confirm the intended screen opens with the correct item. Repeat for each notification type that has a destination.
Exceptions:
  - Notifications with no destination.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-002`

## NTF-RTG-003 Cold start tap handled
high | conditional | fix risk moderate | autofix none | requires: pushNotifications
Intent: Support launch via notification.
Checks:
  - Check initial-message retrieval on cold start routes correctly after init.
Mode: runtime. Look in: Initial message: FirebaseMessaging.instance.getInitialMessage, messaging().getInitialNotification in lib/**/*.dart, **/*.ts | iOS launch: launchOptions[.remoteNotification] in AppDelegate.swift, UNUserNotificationCenter delegate at launch | Android launch: intent extras in the launcher Activity, onNewIntent handling in **/*.kt
FAIL when:
  - Launching from a notification from a killed state opens the default screen
  - The initial message is read but routed before the router exists, so the route is lost
PASS/ACCEPT when:
  - A cold launch from a notification reaches the intended screen
  - Initial message read at startup and routed after readiness
  - Notifications with no destination, listed as an exception
Runtime check: Force-quit the app, send a notification with a known destination, tap it to launch the app from cold, and confirm the intended screen is shown after startup and sign-in.
Exceptions:
  - Notifications with no destination.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-003`

## NTF-RTG-004 Navigation waits for auth and readiness
medium | recommendation | fix risk low | autofix none | requires: pushNotifications, userAuthentication
Intent: Avoid routing before session load.
Checks:
  - Check notification routing is deferred until auth state and router are ready.
Mode: ai-assisted. Look in: Routing from notifications: handlers that call navigator, router.push, context.go, Navigator.pushNamed, NavigationStack path in the same files as NTF-RTG-002 and NTF-RTG-003 | Readiness: auth state listeners, isLoggedIn checks, splash or bootstrap flags, navigatorKey.currentState null checks, pending route variables | Startup: main, App, AppDelegate, MainActivity initialization order
FAIL when:
  - Routing from a notification runs before the router or auth state is ready, so the route is lost or throws
  - A notification route for a protected screen is applied while signed out and no redirect occurs
PASS/ACCEPT when:
  - Routing waits for readiness and a signed-out user is redirected safely
  - Pending route stored and applied after auth and router readiness
  - Notification route resolved by the router's redirect after sign-in
  - Public content targets listed as an exception
Exceptions:
  - Public content targets.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-004`

## NTF-RTG-005 Notification payload validated
medium | recommendation | fix risk low | autofix none | requires: pushNotifications
Intent: Avoid crashes and unsafe navigation.
Checks:
  - Check payload fields are validated and unknown routes fall back safely.
Mode: ai-assisted. Look in: Payload reads: data['route'], data['id'], userInfo[...] casts, jsonDecode of payload fields in **/*.dart, **/*.swift, **/*.kt | Route dispatch: switch or map on route names, Navigator.pushNamed with payload strings, GoRouter location from payload | Parsing: force unwraps, as! casts, !! on extras or payload fields
FAIL when:
  - A missing or malformed payload field causes a crash (force unwrap, unchecked cast)
  - A route string from the payload is pushed as-is, so any path can be opened
PASS/ACCEPT when:
  - Payload fields are validated and unknown routes fall back to a safe screen
  - Typed payload parsing with null and type checks and a default route
  - Payloads from a typed server contract verified in the repository, listed as an exception
Exceptions:
  - Payloads generated by typed server contracts.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-005`

## NTF-RTG-006 Data-only messages handled in background
medium | recommendation | fix risk low | autofix none | requires: pushNotifications
Intent: Support silent sync reliably.
Checks:
  - Check background handlers are top-level, registered and short-running.
Mode: ai-assisted. Look in: Flutter: FirebaseMessaging.onBackgroundMessage, @pragma('vm:entry-point') top-level handler in lib/**/*.dart | iOS: application(_:didReceiveRemoteNotification:fetchCompletionHandler:) and content-available handling in **/*.swift, background task registration | Android: FirebaseMessagingService onMessageReceived in **/*.kt, WorkManager work requests started from the handler
FAIL when:
  - The Flutter background handler is an instance method or closure, so it is never called in the background
  - Background handler performs long network or database work in the main thread with no time limit
PASS/ACCEPT when:
  - A registered background handler runs for data messages and completes within the platform limit
  - Top-level background handler registered with the SDK and short-running work
  - Long work scheduled with WorkManager or a background task API
  - Apps with no data messages, listed as an exception
Exceptions:
  - Apps with no data messages.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-006`

## NTF-RTG-007 Notification badge count maintained
low | recommendation | fix risk trivial | autofix none | requires: pushNotifications
Intent: Keep badge accurate.
Checks:
  - Check badge is updated and cleared when content is read.
Mode: ai-assisted. Look in: Badge updates: setBadgeCount, FlutterAppBadger, applicationIconBadgeNumber, UNUserNotificationCenter setBadgeCount in **/*.dart, **/*.swift | Android counts: ShortcutBadger, badge count in notification builders, setNumber in **/*.kt | Unread state: unread count fields, mark-as-read handlers, read receipts in the same code
FAIL when:
  - The badge is set from the push payload and never cleared when content is read
  - The badge count differs from the unread count shown in the app
PASS/ACCEPT when:
  - Badge count matches the unread count and clears when content is read
  - Badge set from the same unread count as the in-app state
  - Apps without badges, listed as an exception
Exceptions:
  - Apps without badges.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-007`

## NTF-RTG-008 Duplicate notifications collapsed
low | recommendation | fix risk trivial | autofix none | requires: pushNotifications
Intent: Avoid notification spam.
Checks:
  - Check collapse keys, thread identifiers or tags group related messages.
Mode: ai-assisted. Look in: Collapse keys: collapse_key, collapseKey, apns-collapse-id in backend send code and client code | Threading and grouping: threadIdentifier, thread-id, tag, group key, setGroup in client and backend code | Replacement IDs: notification ID reuse in NotificationManager.notify with the same id or tag, or flutter_local_notifications id reuse
FAIL when:
  - Each update to the same conversation or item creates a new notification with a random ID and no grouping
  - Related notifications stack with no collapse or group
PASS/ACCEPT when:
  - Related updates replace or group through a stable identifier
  - Collapse key or apns-collapse-id for updates to the same item
  - Thread identifier or group key for messages in one conversation
  - Independent events listed as an exception
Exceptions:
  - Independent events.
Full procedure and acceptance criteria: `qualityguard rules explain NTF-RTG-008`
