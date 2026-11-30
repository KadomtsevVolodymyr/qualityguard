# app-lifecycle-state: rule instructions

Generated from the rule registry. Do not edit by hand.

## LCY-RST-001 Form input survives backgrounding
high | conditional | fix risk moderate | autofix none | requires: editableTextInput
Intent: Keep typed data when the app is backgrounded or killed.
Checks:
  - Inspect how form controllers and field values are stored (state restoration, saved state, persisted drafts)
  - Test that typed values survive backgrounding and process death, then relaunch
  - Check restored values are shown in the matching fields
Mode: runtime. Look in: Dart: RestorationMixin, RestorableTextEditingController, TextEditingController without restoration, drafts in local storage | Swift: @SceneStorage, @AppStorage for form fields, @State without restoration on a fresh process | Kotlin/Compose: rememberSaveable for text state, SavedStateHandle in ViewModel, remember without saving | Android Views: onSaveInstanceState for EditText values, android:saveEnabled
FAIL when:
  - After the process is killed and relaunched, every typed value in the form is empty
  - Values are restored into the wrong fields after relaunch
PASS/ACCEPT when:
  - Typed values return after background and process death
  - Restored values appear in the correct fields
  - Controllers with restoration IDs that restore their text
  - Draft saved to storage on change and restored on open
Runtime check: Type values into a multi-field form, press home to background the app, terminate the app from the task switcher or with the process kill option, relaunch and reopen the form. Pass when the entered non-sensitive values are restored into their fields.
Exceptions:
  - Sensitive fields such as passwords, card numbers and one-time codes that policy requires to be cleared
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-001`

## LCY-RST-002 Scroll position is preserved
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Maintain scroll position across navigation and rotation.
Checks:
  - Scroll a long list to a middle position, open an item, and navigate back
  - Rotate or resize the device while the list is scrolled and check the position
  - Check the list does not jump to the top on rebuild, unless it refreshes its data on return by design
Mode: runtime. Look in: Dart: ListView without PageStorageKey, ScrollController recreated in build, Navigator push and pop on lists | Swift: List or ScrollView recreated on navigation without scroll restoration | Kotlin/Compose: LazyColumn with rememberLazyListState inside a composable recreated on navigation, rememberSaveable for scroll state | Web: scroll restoration settings in the router, scrollRestoration history API
FAIL when:
  - Going back from a detail screen returns the list to the top
  - Rotating the device resets a long list to its first item
PASS/ACCEPT when:
  - Returning from detail restores the scroll offset
  - Rotation keeps the offset
  - Router scroll restoration configured for the list route
  - Shared list state held in the view model and reused on return
Runtime check: On a long list, scroll to about the middle, open an item, press back. Then scroll again and rotate or resize the device. Pass when the list shows the same position after back navigation and after rotation without a jump to the top.
Exceptions:
  - Feed lists that refresh and reset to the top on return by design
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-002`

## LCY-RST-003 Filter and sort selections are preserved
low | conditional | fix risk moderate | autofix none | requires: none
Intent: Keep filters across navigation and restore.
Checks:
  - Change filter and sort selections on a list or search screen, open a detail screen, and go back
  - Check the selections are still applied after going back and after rotation or process restore
  - Check a reset control exists for active filters
Mode: ai-assisted. Look in: Dart: filter state in StatefulWidget reset on navigation, FilterChip selections, sort dropdowns, providers without keepAlive | Swift: @State filter values in a view recreated on navigation, @AppStorage for filters | Kotlin/Compose: filter state in composables without rememberSaveable, filter state in ViewModel | Web: filter query params in the URL, filter state in component state lost on navigation
FAIL when:
  - Filter chips are cleared after opening a detail screen and returning
  - No clear or reset control exists for an applied filter
PASS/ACCEPT when:
  - Filters persist across back navigation and rotation
  - Reset control clears applied filters
  - Filters kept in the URL or query parameters on the web
  - Filter state held in a view model that the list screen reads on return
Exceptions:
  - Filters intentionally scoped to a single session or to a single visit by design
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-003`

## LCY-RST-004 Configuration change does not reset the screen
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Handle rotation, resize and locale change without losing state.
Checks:
  - Check the activity configuration: android:configChanges usage, whether screen state lives in a ViewModel, and whether onSaveInstanceState or rememberSaveable keeps UI state
  - Rotate the device during an ongoing request and during an open dialog
  - Check the ongoing work completes once and the dialog stays open
Mode: runtime. Look in: AndroidManifest: android:configChanges, android:screenOrientation, resizeableActivity | Kotlin: ViewModel holding UI state, rememberSaveable, onSaveInstanceState, lifecycleScope coroutines started in onCreate | Flutter on Android: MainActivity configChanges, state held in widgets without restoration
FAIL when:
  - Rotating during a save causes the save to run twice or to be lost
  - A dialog is dismissed on rotation and its action is lost
PASS/ACCEPT when:
  - Rotation keeps the form state and the ongoing request result
  - Dialog remains open after rotation
  - Screen state in a ViewModel with request results delivered once
  - Fixed orientation declared in the manifest
Runtime check: On an Android device or emulator, start a request from a screen, rotate the device while the request runs, and confirm the result shows once. Then open a dialog, rotate, and confirm the dialog is still open with its state.
Exceptions:
  - Apps fixed to one orientation where rotation cannot occur
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-004`

## LCY-RST-005 Process death restoration
medium | conditional | fix risk high | autofix none | requires: mobileApp
Intent: Restore essential state after the OS kills the app.
Checks:
  - Check each multi-step flow keeps its essential state through a process kill (restoration IDs, saved state, flow state storage)
  - Kill the app in the background and relaunch it into the flow
  - Check a missing or null restored state fails safely by returning to a parent screen
Mode: runtime. Look in: Android: SavedStateHandle, onSaveInstanceState, rememberSaveable, Parcelable arguments, Intent extras read without null checks | iOS: @SceneStorage, NSUserActivity state, Codable state written to storage, force unwrapped restored values | Flutter: RestorationMixin, RestorableProperty, restorationId, Navigator arguments that may be null after restore
FAIL when:
  - Relaunch after a kill into a mid-flow screen crashes on a null argument
  - Relaunch shows a mid-flow screen with empty required data and no way to proceed
PASS/ACCEPT when:
  - Relaunch restores the flow or falls back to a safe parent without a crash
  - Flow state persisted and reloaded on relaunch
  - Flow that returns to its parent screen when restored state is missing
Runtime check: Start a multi-step flow, go to step 2, background the app, terminate the process from the task switcher or the developer option that kills background apps, then relaunch the app. Pass when the flow restores or returns to a safe parent screen with no crash. Fail on a crash or on a screen with missing required data and no way out.
Exceptions:
  - Flows that reset by policy after interruption, such as payment or identity checks
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-005`

## LCY-RST-006 Interruptions pause media and timers
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Handle calls, notifications and backgrounding.
Checks:
  - Find audio, video and timers (AVPlayer, ExoPlayer, MediaPlayer, just_audio, video_player, Timer.periodic, CountDownTimer, setInterval)
  - Check playback pauses or ducks on audio interruptions and on backgrounding, unless the app is a background-audio app
  - Check timers remain accurate after an interruption and do not run in the background without purpose
Mode: runtime. Look in: Dart: video_player, just_audio, audio_session configuration, Timer.periodic, interruption handlers | Swift: AVPlayer, AVAudioSession interruption notification, UIApplication background task, Timer and DispatchSourceTimer | Kotlin/Android: ExoPlayer, MediaPlayer, AudioFocus request, CountDownTimer, Handler postDelayed | Web: HTMLMediaElement play and pause on visibilitychange, setInterval timers
FAIL when:
  - Video keeps playing with sound during an incoming call
  - Countdown timer keeps counting wrong after the app is backgrounded
PASS/ACCEPT when:
  - Playback pauses on interruption and resumes according to the app's policy
  - Timers show the correct elapsed or remaining time after resume
  - Player that pauses on focus loss and resumes on focus gain
  - Background audio mode declared with an audio session configured for it
Runtime check: Start playback of a video or audio item and a countdown on a timer screen. Trigger an interruption (incoming call simulation, another app taking audio focus, or backgrounding). Pass when playback pauses or ducks, the countdown reflects real elapsed time after return, and playback can be resumed.
Exceptions:
  - Background audio apps with a documented audio session or background mode
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-006`

## LCY-RST-007 Resume refreshes stale data
low | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Refresh data when returning from long background periods.
Checks:
  - Find resume observers (AppLifecycleState.resumed, scenePhase active, onResume, applicationDidBecomeActive, visibilitychange)
  - Check time-sensitive data reloads when the app returns after a long idle period
  - Check the reload does not clear entered input or the current scroll position
Mode: ai-assisted. Look in: Dart: WidgetsBindingObserver didChangeAppLifecycleState resumed, AppLifecycleListener, provider refresh on resume | Swift: scenePhase .active handlers, NotificationCenter didBecomeActive, .onAppear reload | Kotlin/Android: Lifecycle ON_RESUME observers, repeatOnLifecycle, Activity onResume refresh | Web: document visibilitychange, window focus events, refetchOnWindowFocus in query libraries
FAIL when:
  - Screen with time-sensitive data shows the data from before a long background period on resume
  - Resume refresh clears a form the user was filling in
PASS/ACCEPT when:
  - Time-sensitive data refreshes on resume when stale
  - Refresh keeps input and scroll state
  - Refresh on resume only when the last fetch is older than a threshold
  - Realtime subscription that keeps the screen current
Exceptions:
  - Static content that does not change with time
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-007`

## LCY-RST-008 Cold launch shows UI quickly with a launch screen
medium | conditional | fix risk low | autofix conditional | requires: mobileApp
Intent: Present a launch screen that matches first screen.
Checks:
  - Inspect the launch screen assets (LaunchScreen.storyboard, launch_background.xml, splash configuration) and the first screen's background color and layout
  - Check the launch screen matches the first screen to avoid a blank or mismatched flash
  - Check there is no artificial delay added to the launch to show the splash
Mode: ai-assisted. Look in: iOS: LaunchScreen.storyboard, UILaunchScreen in Info.plist, launch image assets, Assets.xcassets LaunchImage | Android: res/drawable/launch_background.xml, windowSplashScreenBackground, core-splashscreen SplashScreen.installSplashScreen, theme Theme.App.Starting | Flutter: flutter_native_splash configuration, LaunchImage assets, pubspec flutter_native_splash block | Code: Thread.sleep or Future.delayed or setTimeout in launch paths that exist only to show a splash
FAIL when:
  - Launch background is white while the app's first screen is dark, causing a flash
  - Launch path contains a fixed delay before the first screen is shown
PASS/ACCEPT when:
  - Launch screen background and layout match the first screen
  - No artificial launch delay exists
  - Launch screen with a solid background matching the first screen
  - Platform SplashScreen API with an icon and a matching windowSplashScreenBackground
Exceptions:
  - Splash screens required by brand guidelines that the app documents
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-008`

## LCY-RST-009 Multi-window and split-screen resilience
low | optional | fix risk moderate | autofix none | requires: none
Intent: Layout adapts when window size changes.
Checks:
  - Resize the window (iPad Split View or Slide Over, Android multi-window, desktop web window) to a narrow width
  - Check the layout adapts without clipped or overflowing content
  - Check the state of the screen is kept when the window size changes
Mode: ai-assisted. Look in: Flutter: MediaQuery.size fixed widths, LayoutBuilder, Expanded versus fixed SizedBox widths, UIRequiresFullScreen in Info.plist | SwiftUI: horizontalSizeClass checks, fixed .frame(width:), UIRequiresFullScreen, supportsMultipleWindows | Android: android:resizeableActivity, WindowSizeClass, fixed dp widths, ConstraintLayout versus absolute sizes | Web: fixed px widths, media queries, container queries
FAIL when:
  - Fixed 400 px wide layout is clipped in a narrow window
  - Resizing resets the screen state
PASS/ACCEPT when:
  - Layout adapts to narrow and wide sizes
  - State survives a resize
  - Responsive layout that uses size classes or constraint-based sizing
  - App that declares full-screen only with a documented reason
Exceptions:
  - Phone-only apps locked to a single orientation and size class by documented design
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-009`

## LCY-RST-010 Key view state survives web reload
low | recommendation | fix risk moderate | autofix none | requires: webUi
Intent: Preserve critical state across reloads.
Checks:
  - Reload the page during a multi-step flow or with filters, selections or an open detail view
  - Check the key view state is restored from the URL, query parameters, sessionStorage or the router state
  - Check sensitive data (tokens, card numbers, personal identifiers) is not written to localStorage or the URL
Mode: ai-assisted. Look in: Routing: URL search params, query parameters, router state (react-router useSearchParams, Next.js searchParams, Vue Router query), history.state | Storage: sessionStorage, localStorage, IndexedDB keys written by flow or view components | Sensitive values: token, password, cardNumber, ssn, session keys written to storage or URL
FAIL when:
  - Reload of a multi-step flow returns to the first step with inputs cleared
  - A token or card number is written to localStorage or the URL
PASS/ACCEPT when:
  - Reload restores the step, selection or filters
  - No sensitive value is stored in the URL or in localStorage
  - Current step and filters carried in URL query parameters
  - Non-sensitive view state persisted in sessionStorage
Runtime check: In a browser, open a multi-step flow or a filtered list, go to a later step or open a detail item, then reload the page. Pass when the same step, item or filters are shown after reload. Check the URL and localStorage contain no tokens, card numbers or personal identifiers.
Exceptions:
  - Transient pages such as one-time confirmation screens that should not be restored
Full procedure and acceptance criteria: `qualityguard rules explain LCY-RST-010`

## INT-RET-001 Return from an external app or browser resumes the pending flow
high | conditional | fix risk low | autofix none | requires: none | confirm: App hands off a flow to a browser, another app, a payment or bank app, or an identity provider and expects the user to return
Intent: A multi-step flow that leaves the app must restore its state when the user comes back, or the user is left on a blank screen or a spinner.
Checks:
  - Find flows that leave the app: OAuth or OIDC browser sessions, payment or bank confirmation pages, email verification links, share sheets, mail composers, map handoffs
  - Check pending state (cart, form, verification step, order id) is persisted before the handoff
  - Check the return path (app link, callback URL, resume handler) restores the step or shows an explicit result
  - Check cancelling in the external app returns the user to the originating screen with a message
Mode: runtime. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt}" | Identifiers: launchUrl, url_launcher, openURL, Linking.openURL, ASWebAuthenticationSession, CustomTabsIntent, SFSafariViewController, window.open, 3DS, redirect_uri, onResume, appLifecycleState
FAIL when:
  - After paying in the bank app, the user returns to a blank checkout and the order is not shown as pending
  - Cancelling the identity provider page leaves a spinner that never ends
PASS/ACCEPT when:
  - Return restores the flow step and shows a result or retry, and cancellation returns to the originating screen
  - Server-side order status polled on return
  - Flow restarts from a saved draft with the same order id
Runtime check: Start a flow that opens an external browser or app, complete it, then cancel it on a second run, and check the state of the originating screen on return.
Exceptions:
  - Flows that complete entirely inside the external app and never return to the app
Full procedure and acceptance criteria: `qualityguard rules explain INT-RET-001`

## INT-TZN-001 Time zone change while the app runs updates displayed and scheduled times
medium | conditional | fix risk low | autofix none | requires: none | confirm: App shows day-based content or schedules local reminders
Intent: Travel or a manual timezone change while the app runs leaves cached local times, 'today' boundaries and local reminders on the old zone.
Checks:
  - Find code that caches formatted local times, computes today or day boundaries once at startup, or schedules local reminders
  - Check the app reacts to timezone or significant time change where it matters: NSSystemTimeZoneDidChange, ACTION_TIMEZONE_CHANGED, or re-evaluating the zone on focus in web apps
  - Check day-based views and reminders recompute or reschedule after the change
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt}" | Identifiers: zonedSchedule, scheduleNotification, DateTime.now, Calendar.current, TimeZone.current, Intl.DateTimeFormat().resolvedOptions().timeZone, AlarmManager, UNCalendarNotificationTrigger
FAIL when:
  - Today's schedule stays on the previous day until restart after the user travels to another zone
  - A daily reminder is stored as a fixed UTC offset and fires an hour early or late after a daylight-saving change
PASS/ACCEPT when:
  - Day boundaries and reminders derive from the current zone or are recreated when the zone changes
  - Reminders scheduled with the zone identifier and recreated on change
  - Fixed-zone content clearly labelled
Runtime check: Change the device timezone by several hours while the app is open, then check the today view and a scheduled reminder time without restarting.
Exceptions:
  - Apps whose time-based content is always in a fixed server timezone and labelled as such
Full procedure and acceptance criteria: `qualityguard rules explain INT-TZN-001`

## INT-LPM-001 Low power mode does not block core flows on background work
medium | conditional | fix risk low | autofix none | requires: backgroundJobs
Intent: Low power mode and background refresh restrictions suspend background sync; foreground actions must keep working and must not show errors for expected suspensions.
Checks:
  - Find core flows that wait for background work to finish before they can be used, such as a button enabled only after a background prefetch
  - Check the UI does not show an error when background refresh is disabled by the OS or low power mode
  - Check stale data is labelled or refreshed when the screen opens
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx}" | Identifiers: workmanager, BGTaskScheduler, background_fetch, WorkManager, isLowPowerModeEnabled, PowerManager.isPowerSaveMode, backgroundRefreshStatus
FAIL when:
  - The Continue button stays disabled until a background sync completes, so users in low power mode cannot proceed
  - Opening the app in low power mode shows 'Sync failed' although the sync was intentionally deferred by the OS
PASS/ACCEPT when:
  - Core actions fetch on demand, and suspended background refresh does not show a false error
  - Foreground fetch with bounded wait
  - Stale content labelled with a refresh control
Exceptions:
  - Apps whose core flow has no background dependency
Full procedure and acceptance criteria: `qualityguard rules explain INT-LPM-001`
