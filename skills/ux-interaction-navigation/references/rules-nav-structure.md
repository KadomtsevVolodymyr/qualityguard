# nav-structure: rule instructions

Generated from the rule registry. Do not edit by hand.

## NAV-STR-001 No dead-end screens
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Ensure every screen offers a way forward or out.
Checks:
  - Walk the route graph from each entry point and list every screen with its exits (back, tabs, buttons, links)
  - Flag screens whose only controls are inert or whose only exit is a control with no action
  - Check empty, error and terminal screens offer a recovery or a way forward
Mode: ai-assisted. Look in: Route tables: GoRouter routes, NavHost composable destinations, UIKit storyboards or NavigationStack destinations, Vue Router or React Router route lists, Next.js app or pages directories | Exits: Navigator.pop, navigate or router.push calls, onPressed or onClick handlers, back buttons, close icons | Inert controls: empty handlers, TODO handlers, disabled buttons with no reason
FAIL when:
  - Screen with no navigation call, no back control and no action other than an inert button
  - Empty or error screen with no retry, back or other recovery
PASS/ACCEPT when:
  - Each screen reaches at least one working exit or action
  - Empty and error screens offer a recovery action
  - Screen whose exit is the platform back gesture or navigation bar back item
  - Terminal confirmation screen with a Done action that returns to the start of the flow
Exceptions:
  - Terminal confirmation screens with a Done action that leaves the flow
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-001`

## NAV-STR-002 Tab state preserved on switching
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Keep scroll position and sub-stack when switching tabs.
Checks:
  - Find the tab container and how each tab's navigation stack and scroll state are kept (IndexedStack, keepAlive, StatefulShellRoute, TabView, bottom nav routes)
  - Check a tab that was scrolled or navigated keeps its position and stack when another tab is selected and then reselected
  - Check reselecting the active tab scrolls to top or pops to the tab root
Mode: ai-assisted. Look in: Flutter: IndexedStack, StatefulShellRoute, PageStorageKey, AutomaticKeepAliveClientMixin, BottomNavigationBar onTap handling | Swift: TabView with NavigationStack per tab, selection binding, scrollToTop on reselect | Kotlin/Compose: NavigationBar with saveState and restoreState, nested NavHost per tab, launchSingleTop | Web: nested routes per tab, tab components unmounted on switch, scroll restoration
FAIL when:
  - Switching tabs and back returns the list to the top and clears the detail stack
  - Reselecting the active tab does nothing
PASS/ACCEPT when:
  - Tab switching keeps position and stack
  - Reselect scrolls to top or pops to root
  - IndexedStack or StatefulShellRoute that keeps each branch alive
  - Navigation bar with saveState and restoreState
Exceptions:
  - Tabs that reset by design, documented in the code
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-002`

## NAV-STR-003 Selected tab and destination are indicated
medium | conditional | fix risk low | autofix none | requires: none
Intent: Make the current location obvious.
Checks:
  - Inspect the selected-state styling of each tab or navigation item
  - Check the selected state is conveyed by something other than color alone (icon fill, label weight, indicator shape)
  - Check the selected state is exposed to assistive technology (selected, aria-current, isSelected)
Mode: ai-assisted. Look in: Flutter: BottomNavigationBar currentIndex with selectedLabelStyle, NavigationBar selectedIndex, custom tab items with color-only selection | Swift: TabView selection, tabItem with symbolVariant, UITabBarItem selectedImage | Kotlin/Compose: NavigationBarItem selected parameter, NavigationRailItem, Tab selected | Web: nav links with aria-current=page, active class styles, role tab with aria-selected
FAIL when:
  - Selected tab differs only in color and no accessible selected state is set
  - Custom tab bar item has no selected attribute or semantics
PASS/ACCEPT when:
  - Selected item has a non-color indicator and an accessible selected state
  - Platform navigation bar that shows a filled icon and an indicator for the selected item
  - Custom tab with aria-selected and a visible underline
Exceptions:
  - Apps with a single destination
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-003`

## NAV-STR-004 Deep links to missing content fail gracefully
medium | conditional | fix risk moderate | autofix none | requires: deepLinks
Intent: Avoid blank or crashing screens on stale links.
Checks:
  - Open deep links for deleted items, unauthorized items, malformed ids and items the user cannot access
  - Check the resulting screen shows a not-found or no-access message with a route home
  - Check the app does not crash or show a blank screen
Mode: ai-assisted. Look in: Routes: GoRouter errorBuilder or errorPageBuilder, NavHost deep link arguments, catch-all routes, Next.js not-found.tsx, React Router errorElement | Detail loading: repository calls by id that return null or throw on missing items, force unwrap of fetched entity, !! in Kotlin | Handlers: onOpenURL, app_links or uni_links handlers, universal link parsers
FAIL when:
  - Stale link opens a blank detail screen
  - Null entity from a missing id is force unwrapped and crashes the screen
PASS/ACCEPT when:
  - Invalid id shows a not-found message with a route home
  - No crash or blank screen is reachable from a stale link
  - Not-found screen with a button to the home screen
  - Server-side redirect for invalid links to a documented fallback
Exceptions:
  - Deep links validated server-side that redirect to a documented fallback page
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-004`

## NAV-STR-005 Deep links requiring auth resume after login
medium | conditional | fix risk moderate | autofix none | requires: deepLinks, userAuthentication
Intent: Return users to their intended destination after sign-in.
Checks:
  - Open a deep link to a protected screen while signed out
  - Check the app stores the intended destination before showing the sign-in screen
  - Check the intended screen opens after sign-in, and stale or expired destinations are dropped
Mode: ai-assisted. Look in: Guards: GoRouter redirect with a from or return location, NavHost auth redirect with arguments, Next.js middleware redirects with callbackUrl, React Router protected route with state from | Storage: pendingDeepLink, returnTo, redirectUrl, callbackUrl, intended route saved before sign-in | Auth flows: post-login navigation handlers that read the saved location
FAIL when:
  - Signed-out deep link lands on the home screen after login and the intended item is lost
  - A saved destination from days earlier opens after sign-in
PASS/ACCEPT when:
  - Signed-out deep link opens the intended screen after sign-in
  - Saved destinations expire or are cleared
  - Router redirect that carries the original location as a query parameter and restores it after sign-in
  - Backend redirect with a return URL that the app honors
Exceptions:
  - Apps without accounts or with all deep link destinations public
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-005`

## NAV-STR-006 Navigation depth is reasonable
informational | optional | fix risk high | autofix none | requires: none
Intent: Avoid burying frequent features deep in the hierarchy.
Checks:
  - Count the taps needed to reach the app's top tasks from the home or main screen
  - Check a shortcut, search or home-screen entry exists for the frequent tasks
  - Check the hierarchy matches how the product groups its features (no fixed tap threshold is defined here)
Mode: ai-assisted. Look in: Route definitions and nested navigation graphs, bottom navigation or drawer entries, home screen shortcut lists | Search or quick-action entry points: search bars, quick actions, shortcuts, floating action buttons
FAIL when:
  - A top task is reachable only through a long chain of nested screens with no shortcut or search entry
  - A feature the home screen promotes is buried under settings
PASS/ACCEPT when:
  - Top tasks are reachable through the main navigation, a shortcut or search
  - Step counts for top tasks are recorded in the report
  - Frequent task reachable from a home shortcut or quick action
  - Deep hierarchy for a task that is rarely used and is documented as such
Exceptions:
  - Admin and back-office tools where depth is accepted by design
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-006`

## NAV-STR-007 Same screen is not pushed repeatedly
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Prevent duplicate stack entries from double taps.
Checks:
  - Find tap handlers that push or navigate on a row, card or button (navigator push, router.push, navigate, NavigationLink)
  - Check navigation guards or in-flight flags prevent a second push from a rapid double tap
  - Check the navigation library deduplicates same-route pushes where it does so by default
Mode: runtime. Look in: Flutter: Navigator.push in onTap without a guard, context.push with go_router, InkWell onTap navigation | Swift: NavigationLink or path.append in tap handlers, Button action pushing a destination without a guard | Kotlin/Compose: navController.navigate in onClick without launchSingleTop, row onClick navigation | Web: router.push in onClick without a pending flag, anchor elements with navigation handlers
FAIL when:
  - A rapid double tap on a list row pushes the same detail screen twice
  - The back stack shows the same screen twice after one tap sequence
PASS/ACCEPT when:
  - A rapid double tap leaves one screen on the stack
  - Back depth equals the forward actions taken
  - Navigation call guarded by an isNavigating flag reset after the transition
  - Navigation library with single-top or duplicate-route protection
Runtime check: On a list screen, double-tap a row quickly (within 200 ms) and then press back. Pass when the detail screen appears once and back returns to the list in one step. Repeat on a card or button that navigates.
Exceptions:
  - Intentionally nested screens of the same type, such as a folder inside a folder
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-007`

## NAV-STR-008 Web links are real links
medium | conditional | fix risk low | autofix none | requires: webUi
Intent: Use anchors with URLs for navigation so open-in-new-tab and history work.
Checks:
  - Search for click handlers on div, span, li or button elements that change the location (window.location assignments, router.push in onClick, history.pushState)
  - Check navigation targets are anchors with an href that is a real URL
  - Check buttons are used only for actions with side effects
Mode: ai-assisted. Look in: Handlers: onClick with window.location.href, location.assign, router.push or navigate called from a non-anchor element, div or span with onClick and a route change | Components: button elements with navigate or history.push calls, cards wrapped in a clickable div that routes | Anchors: a elements with href, Link components from routers
FAIL when:
  - Card is a div with an onClick that routes to a detail page, with no anchor or href
  - Navigation button used to move to a page while the link cannot be opened in a new tab
PASS/ACCEPT when:
  - Navigation targets are anchors with href
  - Buttons perform actions only
  - Router Link component that renders an anchor with href
  - Button that submits a form or performs an action and does not change the URL by itself
Exceptions:
  - Actions with side effects that also navigate, such as a logout button that clears state before redirecting
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-008`

## NAV-STR-009 Modal flows have explicit completion
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Give modal flows a clear done and cancel path.
Checks:
  - List modally presented flows (modal routes, sheets, full-screen dialogs that contain multiple steps)
  - Check each modal has an explicit done or save action and an explicit cancel or close action
  - Check an interrupted modal flow (system dismissal, app backgrounding) resumes or discards sensibly
Mode: ai-assisted. Look in: Flutter: showModalBottomSheet, showDialog with multi-step content, fullscreenDialog routes, Navigator.pop with results | Swift: .sheet, .fullScreenCover, presentation with NavigationStack inside, dismiss actions | Kotlin/Compose: ModalBottomSheet, Dialog with steps, navController routes with dialog destinations | Web: dialog element or modal components with multi-step content, close buttons, Escape handlers
FAIL when:
  - Multi-step modal has no done and no cancel control
  - Interactive dismissal of a multi-step modal discards state silently
PASS/ACCEPT when:
  - Modal ends through an explicit done or cancel action
  - Interrupted modals resume or discard predictably
  - Full-screen modal with Close in the top bar and Done in the footer
  - Sheet with Cancel and Save buttons that returns the result to the caller
Exceptions:
  - Alerts and single-choice dialogs that are already complete with one action
Full procedure and acceptance criteria: `qualityguard rules explain NAV-STR-009`
