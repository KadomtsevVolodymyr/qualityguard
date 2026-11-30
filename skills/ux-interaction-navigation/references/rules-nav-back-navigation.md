# nav-back-navigation: rule instructions

Generated from the rule registry. Do not edit by hand.

## NAV-BCK-001 Android back button is handled predictably
high | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Make system back navigate to the previous logical screen.
Checks:
  - Find system back handlers and callbacks (onBackPressed overrides, BackHandler, OnBackPressedCallback, PopScope, WillPopScope, back key interception)
  - Check whether back returns to the previous logical screen or dismisses the topmost overlay first
  - Check no screen traps back or ignores it without a visible reason, and that back on the root exits the app
Mode: ai-assisted. Look in: Kotlin: BackHandler, OnBackPressedCallback, onBackPressedDispatcher, onBackPressed override, KeyEvent.KEYCODE_BACK interception | Flutter: WillPopScope, PopScope canPop, Navigator.maybePop overrides, onWillPop callbacks | Android Views: OnBackPressedCallback, FragmentManager back stack handling
FAIL when:
  - Back does nothing on a screen with no visible reason
  - Back jumps from a detail screen to the app root instead of the previous screen
PASS/ACCEPT when:
  - Back follows the logical stack and closes overlays first
  - Back on the root exits the app
  - Handler that closes a drawer or dialog and then calls the default back
  - Navigation library default back behavior with no custom code
Exceptions:
  - Kiosk apps with documented back behavior
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-001`

## NAV-BCK-002 Predictive back compatibility
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Support the predictive back animation on Android 13+.
Checks:
  - Check for deprecated onBackPressed overrides and key-event interception of KEYCODE_BACK in activities and fragments
  - Check the app opts in to predictive back callbacks where the app targets Android 13 or newer
  - Check custom back handling does not break the predictive back preview animation
Mode: ai-assisted. Look in: Manifest: android:enableOnBackInvokedCallback, targetSdkVersion in build.gradle | Kotlin: override fun onBackPressed, onKeyDown with KEYCODE_BACK, OnBackPressedCallback, BackHandler, OnBackInvokedDispatcher | Flutter: WillPopScope (deprecated path), PopScope canPop, onPopInvoked, android manifest enableOnBackInvokedCallback
FAIL when:
  - Activity overrides onBackPressed without calling super on an app targeting Android 13 or newer, with predictive back enabled
  - KEYCODE_BACK is consumed in onKeyDown so the system back animation never runs
PASS/ACCEPT when:
  - Back handling uses the supported callback APIs
  - No key interception blocks the predictive back callback
  - Callbacks registered through OnBackPressedDispatcher with enabled flags
  - PopScope with canPop bound to the dirty state
Exceptions:
  - Apps that target SDK levels below Android 13 only, where predictive back is not active
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-002`

## NAV-BCK-003 iOS interactive swipe-back is not disabled without reason
medium | conditional | fix risk moderate | autofix none | requires: mobileApp
Intent: Preserve the edge-swipe pop gesture.
Checks:
  - Check navigation controllers and custom back buttons for the interactivePopGestureRecognizer setting
  - Check the gesture recognizer delegate does not return false for pushed screens
  - Check a custom back button keeps the swipe-back gesture enabled
Mode: ai-assisted. Look in: UIKit: interactivePopGestureRecognizer.isEnabled, UIGestureRecognizerDelegate gestureRecognizerShouldBegin, navigationItem.hidesBackButton, custom leftBarButtonItem back buttons | SwiftUI: .navigationBarBackButtonHidden, NavigationStack with custom back button, .gesture overrides on pushed views | Flutter on iOS: CupertinoPageRoute, custom back handling with PopScope
FAIL when:
  - interactivePopGestureRecognizer is disabled on a pushed screen with no close control and no conflict
  - Custom back button hides the default back gesture on every pushed screen
PASS/ACCEPT when:
  - Edge swipe pops pushed screens
  - Any disabled swipe is limited to a documented conflict with an explicit exit
  - Swipe disabled only while a horizontal swipe control occupies the left edge, with a visible back button present
  - Modal full-screen flow with an explicit close button
Exceptions:
  - Full-screen flows with an explicit close control and a documented reason for disabling the swipe
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-003`

## NAV-BCK-004 Browser back and forward work in single-page apps
high | conditional | fix risk moderate | autofix none | requires: webUi
Intent: Keep URL and history in sync with visible views.
Checks:
  - Check route changes use the History API (pushState, replaceState) or the router library, not only internal state
  - Test browser back and forward after a navigation within the app
  - Check the URL matches the visible view after each navigation
Mode: ai-assisted. Look in: History API: history.pushState, history.replaceState, popstate listeners, window.location.href assignments | Routers: react-router Link and navigate, Vue Router push, Angular Router navigate, Next.js router.push, SvelteKit goto | Anti-patterns: state-only view switches with no URL change, onClick handlers that swap components without a route
FAIL when:
  - A detail view opens by component state with no URL change, so back leaves the app
  - Navigation replaces the history entry on every step when the user expects back to work
PASS/ACCEPT when:
  - Each view has its own URL and browser back returns to the previous one
  - Forward restores the same view
  - Route change through a router link that pushes a history entry
  - Replace-history navigation for a wizard step documented as intentional
Exceptions:
  - Wizards or flows that intentionally replace history entries, documented in the code
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-004`

## NAV-BCK-005 Back does not loop or trap
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Avoid redirect loops and screens with no exit by back.
Checks:
  - Trace back from splash, loading, auth and redirect screens to the screen beneath them in the stack
  - Check redirects use replace semantics (pushReplacement, replace, go, pushAndRemoveUntil) rather than push
  - Check the user can always leave a screen with back or a visible exit
Mode: ai-assisted. Look in: Flutter: context.go, context.push, Navigator.pushReplacement, pushAndRemoveUntil, GoRouter redirect callbacks | Swift: NavigationPath reset, dismiss chains, navigationController setViewControllers | Kotlin/Compose: navController.navigate with popUpTo inclusive, launchSingleTop, redirect composables | Web: router.replace versus router.push in redirects, Navigate element with replace, beforeEnter guards
FAIL when:
  - Back from the home screen returns to the splash or the login redirect
  - A redirect pushes a new screen on top of the transient one, so back loops between them
PASS/ACCEPT when:
  - Transient screens are not reachable by back
  - Every screen offers a route out
  - Redirect with replace semantics that removes the splash from the stack
  - Forced legal screen with a documented exit path
Exceptions:
  - Forced flows such as a required legal or terms acceptance that intentionally blocks exit, with a documented exit path
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-005`

## NAV-BCK-006 Back after login or logout is safe
high | conditional | fix risk moderate | autofix none | requires: userAuthentication
Intent: Prevent returning to authenticated screens after logout or to login after sign-in.
Checks:
  - Trace the navigation stack on sign-in success (is the login screen removed from the stack)
  - Trace the stack on logout (are protected screens removed so back cannot reach them)
  - Test back after sign-in and after logout
Mode: ai-assisted. Look in: Flutter: context.go or pushAndRemoveUntil on sign-in and sign-out, GoRouter redirect with auth state, FirebaseAuth authStateChanges listeners | Swift: root view swap on auth state, NavigationPath reset on sign-out | Kotlin/Compose: popUpTo inclusive on sign-in and sign-out, root NavHost auth redirect | Web: router.replace after login and logout, auth guards on protected routes, Supabase onAuthStateChange redirect
FAIL when:
  - After sign-out, the back button returns to a protected profile screen
  - After sign-in, the back button returns to the login form
PASS/ACCEPT when:
  - Back after sign-out cannot reach protected screens
  - Back after sign-in does not return to login
  - Root auth switch that replaces the whole navigation stack
  - Router guard that redirects protected routes to login with replace semantics
Exceptions:
  - Apps without accounts
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-006`

## NAV-BCK-007 Dialogs and sheets close on back before screen
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Layer back handling in visual order.
Checks:
  - Open each dialog, bottom sheet, menu and drawer, then press the system back action (or the web Escape key)
  - Check the topmost overlay closes first and the screen beneath stays
  - Check non-dismissible overlays offer an explicit close control
Mode: ai-assisted. Look in: Flutter: showDialog, showModalBottomSheet, showMenu, Drawer, isDismissible, barrierDismissible, PopScope on dialogs | Swift: .sheet, .alert, .confirmationDialog, interactiveDismissDisabled | Kotlin/Compose: AlertDialog, ModalBottomSheet with confirmValueChange, DropdownMenu, BackHandler on overlays | Web: dialog element with Escape handling, modal focus traps, aria-modal overlays
FAIL when:
  - Back with a bottom sheet open closes the whole screen instead of the sheet
  - Overlay that blocks back has no visible close action
PASS/ACCEPT when:
  - Back closes the topmost overlay first
  - Blocking overlays have a visible way out
  - Route-based overlay that the navigator pops first
  - Alert with a Cancel action that also closes on back
Exceptions:
  - Blocking progress dialogs that cannot be cancelled while a required operation runs, with a documented completion path
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-007`

## NAV-BCK-008 Back from deep link lands in sensible parent
medium | conditional | fix risk moderate | autofix none | requires: deepLinks
Intent: Give deep-linked screens a logical back path.
Checks:
  - Open each deep link in a cold start and in a warm start, then press back
  - Check the back action lands on the logical parent screen rather than exiting the app
  - Check a parent stack exists for the deep-linked screen
Mode: ai-assisted. Look in: Android: intent-filter in AndroidManifest, TaskStackBuilder, Navigation deepLinks, onNewIntent handling | iOS: onOpenURL, NSUserActivity handling, universal link handlers, NavigationPath building a stack | Flutter: go_router routes and redirect, uni_links or app_links handlers, initialLocation from link | Web: router routes for deep URL paths, initial route matching without parent routes
FAIL when:
  - Cold-start deep link opens the detail screen and back closes the app
  - Warm start deep link pushes the target onto an unrelated screen with no parent
PASS/ACCEPT when:
  - Back from a deep-linked screen goes to the logical parent
  - The app does not exit from a non-root deep-linked screen
  - Nested routes so the parent is in the stack under the deep-linked screen
  - Back on a single-entry deep link that goes to the home screen by explicit design
Exceptions:
  - Single-screen deep targets such as a share sheet or a one-off confirmation page, where exit is expected
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-008`

## NAV-BCK-009 In-app back control on screens that need one
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Provide visible back or close on pushed screens.
Checks:
  - Check every pushed or modal screen has a visible back, close or done control
  - Check the control has an accessible name
  - Check the control is not hidden under a system bar or behind a keyboard
Mode: ai-assisted. Look in: Flutter: Scaffold with no AppBar on pushed screens, AppBar automaticallyImplyLeading false, IconButton with Icons.arrow_back or close | Swift: .navigationBarBackButtonHidden(true) without a custom back, toolbar items, .toolbar with close | Kotlin/Compose: TopAppBar with navigationIcon absent on a pushed screen, IconButton with ArrowBack or Close | Web: modal dialogs without a close button, full-page routes without a header back link
FAIL when:
  - Pushed screen has no app bar and no visible way out except the system back gesture
  - Icon-only close button has no accessible label
PASS/ACCEPT when:
  - Each pushed or modal screen has a visible exit
  - Exit controls have accessible names
  - Native back item in the navigation bar
  - Close button in a modal sheet header
Exceptions:
  - Platform navigation bars that already provide a back control
Full procedure and acceptance criteria: `qualityguard rules explain NAV-BCK-009`
