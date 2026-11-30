# ux-async-states: rule instructions

Generated from the rule registry. Do not edit by hand.

## UX-STA-001 Loading state for async content
medium | conditional | fix risk low | autofix none | requires: httpClient
Intent: Show users that content is on its way instead of a blank screen.
Checks:
  - Find screens that fetch data on entry, on tab selection or on pull
  - Verify a loading indicator or skeleton is visible between request start and first content
  - Check the indicator is removed on success and on failure
Mode: ai-assisted. Look in: Dart: FutureBuilder, StreamBuilder, CircularProgressIndicator, Shimmer or skeleton widgets, Bloc or Riverpod loading states | Swift: ProgressView, .task with isLoading state, redacted placeholders | Kotlin/Compose: CircularProgressIndicator, isLoading state flows, Shimmer placeholders | Web/React: isLoading or isPending from react-query or SWR, Suspense fallbacks, skeleton components
FAIL when:
  - Screen renders an empty body with no indicator while the first request is in flight
  - Loading flag is set and never cleared after an error
PASS/ACCEPT when:
  - A progress indicator or skeleton is visible from request start until content or error appears
  - Loading state is cleared on both outcomes
  - Skeleton placeholder layout matching the content shape
  - Suspense fallback or FutureBuilder waiting branch that shows a progress indicator
Exceptions:
  - Content served from a synchronous local cache that renders instantly
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-001`

## UX-STA-002 Empty state for empty collections
medium | conditional | fix risk low | autofix conditional | requires: none
Intent: Explain an empty list or search result instead of showing a blank area.
Checks:
  - Trace what renders when a list, feed or search result has zero items
  - Check the empty view is distinct from the loading and error views
  - Check the empty view says what is missing and offers a next action when one exists
Mode: ai-assisted. Look in: Dart: ListView.builder with itemCount, isEmpty checks, empty state widgets, RefreshIndicator child | Swift: List or ForEach followed by .overlay or ContentUnavailableView, isEmpty conditions | Kotlin/Compose: LazyColumn with items, isEmpty branches, EmptyState composables | Web/React: arr.length === 0 branches, empty-state components, table with no rows
FAIL when:
  - Empty result renders a blank area with no message
  - Empty branch shows the same text as the loading or error state
PASS/ACCEPT when:
  - Empty collections show explicit empty copy distinct from loading and error
  - Empty view includes a next action where one exists
  - ContentUnavailableView or equivalent empty component with a message and action
  - Empty list hidden behind a shared empty component with explicit copy
Exceptions:
  - Lists that can never be empty by construction, such as a fixed set of settings rows
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-002`

## UX-STA-003 Error state with retry
high | conditional | fix risk low | autofix conditional | requires: httpClient
Intent: Let users recover from a failed load without leaving the screen.
Checks:
  - Find failure branches of data loading (catch blocks, Result.failure, error state, onError callbacks)
  - Verify a visible human-readable error message and a retry control appear
  - Check retry re-issues the request and shows the loading state again
Mode: ai-assisted. Look in: Dart: catch blocks in FutureBuilder or Bloc error states, ErrorView or ErrorState widgets with onRetry | Swift: .alert on error, error state views with Retry Button, Result failure branches | Kotlin/Compose: Error state in ViewModel UiState, Retry button handlers, Snackbar with action | Web/React: error state with a retry button, react-query error and refetch, SWR error and mutate
FAIL when:
  - Load failure leaves the screen blank or shows an exception string with no retry
  - Retry control exists but does not re-issue the request
PASS/ACCEPT when:
  - Failure shows a plain-language message and a retry control that re-runs the same load
  - Retry returns the screen to the loading state
  - Shared error widget that takes an onRetry callback wired to the screen's load method
  - Global retry banner that is visible on the screen and re-runs the failed request
  - Error state inside a pull-to-refresh scrollable (RefreshIndicator, refreshable, SwipeRefresh) that lets the user retry
Exceptions:
  - Screens where failure is handled by a global retry banner that is visible on that screen and re-issues the request
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-003`

## UX-STA-004 Distinct loading, empty and error states
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Prevent an error or loading phase from being displayed as an empty result.
Checks:
  - Check the screen state is modeled as distinct cases (loading, empty, error, content) rather than one nullable or empty list
  - Check an error or initial null never falls through to the empty message
  - Check each state renders different UI
Mode: ai-assisted. Look in: Dart: sealed UiState or Freezed union types, AsyncValue (loading, data, error), Bloc states, nullable List? fields used as state | Swift: enum LoadState with cases, Result<[T], Error>, optional array state | Kotlin: sealed UiState classes, StateFlow with nullable list, Resource or Result wrappers | Web/React: status fields with idle, loading, error, success, or data && data.length checks
FAIL when:
  - Screen state is a nullable list where null means both loading and error, and the UI shows empty text for null
  - Error sets the list to empty and the screen shows the empty message
PASS/ACCEPT when:
  - Each state renders a different view and error never produces the empty view
  - Initial state renders loading
  - AsyncValue or sealed union with loading, data and error cases rendered separately
  - Explicit status enum with an empty flag set only on successful zero-item results
Exceptions:
  - Trivial screens with a single source that cannot fail
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-004`

## UX-STA-005 Success confirmation for user-initiated saves
low | conditional | fix risk low | autofix conditional | requires: none
Intent: Confirm that a save, send or purchase actually went through.
Checks:
  - Find save, send, submit and purchase actions that complete with a server or local write
  - Check the result is communicated by navigation, an inline change or a transient message
  - Check the confirmation does not block the next step
Mode: ai-assisted. Look in: Dart: ScaffoldMessenger.showSnackBar after save, Navigator.pop with result, Toast on success | Swift: alert or banner on success, dismiss after save with a visible result, toast libraries | Kotlin/Android: Snackbar.make after save, Toast.makeText, navigation after save with result | Web/React: toast.success, notification on successful response, navigation after mutation with a message
FAIL when:
  - Save succeeds and the screen shows no change, no message and no navigation
  - Success feedback is a blocking dialog that must be dismissed before the next step
PASS/ACCEPT when:
  - Successful save shows a transient message, an inline change, or navigates to the result
  - Feedback does not block the next action
  - Navigation back to a list that shows the new item highlighted
  - Inline text or check icon that appears next to the saved field
Exceptions:
  - Actions whose result is already visible, such as toggling a switch or reordering a list item
  - Saves that navigate to a destination screen that clearly shows the saved item
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-005`

## UX-STA-006 Pending state on submit controls
medium | conditional | fix risk low | autofix none | requires: none
Intent: Show that a submission is in progress and prevent repeated taps.
Checks:
  - Inspect submit and save handlers for a busy flag, in-flight guard or disabled state while the request runs
  - Verify progress is visible on or near the control while pending
  - Check the control is restored after failure
Mode: ai-assisted. Look in: Dart: ElevatedButton with onPressed null while loading, CircularProgressIndicator inside button, isLoading flags | Swift: Button with .disabled while isSaving, ProgressView inside button label | Kotlin/Compose: Button enabled = !isLoading with CircularProgressIndicator, loading state in ViewModel | Web/React: button disabled={isSubmitting} with spinner, loading props on design system buttons
FAIL when:
  - Save button stays enabled and unchanged while the request runs
  - Control stays disabled permanently after a failed request
PASS/ACCEPT when:
  - Pending control shows progress and ignores repeat taps
  - Failure restores the control to a usable state
  - Button with a spinner and disabled state while the request is in flight
  - Shared loading button component that sets busy and disabled from one prop
Exceptions:
  - Idempotent fire-and-forget actions such as analytics events
  - Form submissions, which UX-INP-004 covers for duplicate-submission protection; this rule covers the visible pending state on any submit or save control
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-006`

## UX-STA-007 Background refresh keeps stale content visible
low | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Avoid wiping visible content when a refresh starts or fails.
Checks:
  - Check refresh code paths for clearing the list or content before the new data arrives
  - Check a refresh failure keeps the last loaded data visible
  - Check the refresh indicator reflects a background refresh without replacing the content with a blank or error page
Mode: ai-assisted. Look in: Dart: RefreshIndicator onRefresh that sets state to loading before the new future, setState to null before fetch | Swift: .refreshable with state reset, List data cleared before await | Kotlin/Compose: PullToRefreshBox, refresh clearing the list state before load | Web/React: refetch that resets data, keepPreviousData or placeholderData in query libraries
FAIL when:
  - Refresh sets the list to empty or loading before the request, so visible content disappears
  - Refresh failure replaces the list with an error page
PASS/ACCEPT when:
  - Content remains visible during and after a failed refresh
  - Refresh failure shows a non-blocking message
  - Refresh that keeps existing items and shows an indicator, replacing them only on success
  - Query library refetch with keep-previous-data behavior
Exceptions:
  - Screens where stale data is unsafe, such as account balances after a transfer, which should show a loading state instead
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-007`

## UX-STA-008 Pull-to-refresh where users expect fresh data
informational | optional | fix risk low | autofix conditional | requires: none
Intent: Offer a standard refresh gesture on feed-like lists.
Checks:
  - Identify feeds and lists backed by remote data
  - Check a pull-to-refresh gesture or a visible refresh control exists
  - Check the refresh indicator ends on success and on failure
Mode: ai-assisted. Look in: Dart: RefreshIndicator, CustomScrollView with RefreshIndicator, onRefresh | Swift: .refreshable on List or ScrollView, UIRefreshControl | Kotlin/Compose: PullToRefreshBox, SwipeRefresh, refreshing state | Web: pull-to-refresh libraries on mobile web, visible refresh buttons on feeds
FAIL when:
  - Feed screen has no refresh gesture or control
  - Refresh indicator keeps spinning after the request fails
PASS/ACCEPT when:
  - Feed screens refresh by gesture or visible control
  - Refresh indicator stops on both outcomes
  - Refresh button in the app bar on a feed screen
  - Shared list wrapper that attaches the refresh gesture to every feed
Exceptions:
  - Real-time lists that update automatically and have no user-expected refresh
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-008`

## UX-STA-009 Bounded waiting with timeout feedback
medium | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Make sure an indefinite wait ends in a visible outcome.
Checks:
  - Find network calls behind visible spinners or progress indicators
  - Check each call has a timeout configured at the request or client level
  - Verify the timeout path leads to a retryable error state
Mode: ai-assisted. Look in: Dart: Dio BaseOptions connectTimeout, receiveTimeout, http .timeout(Duration), Future.timeout | Swift: URLSessionConfiguration timeoutIntervalForRequest, URLRequest timeoutInterval | Kotlin/Android: OkHttp connectTimeout, readTimeout, withTimeout in coroutines | Web/React: AbortSignal.timeout, AbortController with setTimeout, axios timeout option
FAIL when:
  - Request has no timeout and the spinner can run forever
  - Timeout exception leaves the spinner visible or shows no error
PASS/ACCEPT when:
  - Every spinner-backed request has a finite timeout that switches to an error state with retry
  - Client-level timeout that applies to every request and maps to a retryable error
  - Progress screen with explicit cancel for long jobs
Exceptions:
  - Long-running jobs that show explicit progress and provide a cancel control
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-009`

## UX-STA-010 Partial failure is not shown as total failure
low | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Keep working sections usable when one of several sources fails.
Checks:
  - Find screens that combine several requests into one view (dashboards, profile pages with multiple sections)
  - Check a failure in one request does not blank the whole screen
  - Check retry targets only the failed section
Mode: ai-assisted. Look in: Dart: multiple FutureBuilder or AsyncValue providers in one build, Future.wait, combined state with one error flag | Swift: multiple .task calls with shared isLoading, combined state enum | Kotlin/Compose: combine of several flows into one UiState, coroutineScope async calls | Web/React: several useQuery calls in one component, Promise.all with one error branch
FAIL when:
  - One failed request in Promise.all or Future.wait replaces the whole screen with an error
  - Retry reloads all sections even though only one failed
PASS/ACCEPT when:
  - Each section has independent loading and error state
  - Retry targets the failed section
  - Per-section AsyncValue or query states rendered independently
  - Single aggregate request on the server that returns partial results with per-section error flags
Exceptions:
  - Screens where sections depend on each other's data, so a failure must block the dependent sections
Full procedure and acceptance criteria: `qualityguard rules explain UX-STA-010`

## UX-TXT-007 Status labels are not truncated into ambiguity
medium | conditional | fix risk low | autofix none | requires: none | confirm: The app shows order, payment, approval or delivery states
Intent: Keep state labels readable so that distinct states never look the same.
Checks:
  - Find status badges, chips and pills that show order, payment, approval or delivery state
  - Check each for a line limit or fixed width that can cut the state word
  - Check whether two different states can end up with the same visible prefix
Mode: ai-assisted. Look in: Flutter: Chip, Badge or Container with Text maxLines and overflow near status, state or badge names in lib/**/*.dart | SwiftUI: Text with lineLimit inside Capsule, badge or status views in **/*.swift | Compose: AssistChip, SuggestionChip or Surface with Text maxLines near status values in **/*.kt | Web: status, badge or chip class with text-overflow or fixed width in **/*.css, **/*.tsx
FAIL when:
  - A status badge or chip cuts its word so that two different states read the same
  - A status label is truncated and the state is not shown in a detail view or tooltip
PASS/ACCEPT when:
  - Every status value is distinguishable and complete at the largest text size
  - Status badge with a complete state word that wraps or fits its width
  - Truncated badge where the full status appears on the same row or detail screen
Runtime check: Create orders in the two states with the most similar names. Open the list at the largest text size and confirm the badges read differently and in full.
Exceptions:
  - Badge with a dot or color plus a state name in a detail view that shows the full status
Full procedure and acceptance criteria: `qualityguard rules explain UX-TXT-007`

## UX-INT-014 Rapid repeated taps on toggles settle on the final state
medium | conditional | fix risk moderate | autofix none | requires: httpClient | confirm: The app updates toggles locally before the server confirms
Intent: Make sure an optimistic toggle (like, follow, bookmark, notification switch) shows the server state after quick repeated taps.
Checks:
  - Find toggles that update local state before a request and send one request per tap
  - Check whether responses are applied in request order or with a latest-intent guard
  - Check whether the displayed state is reconciled with the server response or a failure
Mode: ai-assisted. Look in: Flutter: onChanged that calls setState then an async repository call with no request token in lib/**/*.dart | SwiftUI: Toggle binding that starts a Task per change with no serialization in **/*.swift | Compose: state updated then several coroutines launched per click with no mutex or latest-wins in **/*.kt | React: onClick that flips local state then fetch or mutate with no sequence check in **/*.tsx
FAIL when:
  - An optimistic toggle sends a request per tap and applies responses out of order, so the displayed state no longer matches the server after quick taps
  - A failed request leaves the toggle in the optimistic state with no reconciliation
PASS/ACCEPT when:
  - After quick repeated taps and failures, the displayed state matches the final server state
  - Requests serialized per item with the last intent sent
  - State reconciled to the server response on every completion
Runtime check: Tap a like button three times quickly on a slow network. Confirm the final visible state matches the server state once responses return.
Exceptions:
  - Toggles that send a single request on release with no optimistic state
Full procedure and acceptance criteria: `qualityguard rules explain UX-INT-014`

## CNS-ERR-001 Same operation reports failure the same way on every entry point
high | conditional | fix risk low | autofix none | requires: none
Intent: The same save failing silently from one screen and visibly from another makes users believe their data was stored when it was not.
Checks:
  - Find each entry point that calls the same use case, repository method or endpoint
  - Compare failure branches: visible message, retry control, silent logging only, or no handling
  - Check no entry point drops a failed state change silently
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | catch blocks around repository or service calls, empty catch, .catch(() => {}), try? in Swift, runCatching without handling
FAIL when:
  - Save from the detail screen shows an error snackbar, but the inline editor catches the error and logs it, so edits appear saved and are lost
  - A toggle that sends a preference change fails silently on one screen and reverts with an error on another
PASS/ACCEPT when:
  - Every entry point shows the failure and keeps the user input or offers retry
  - Shared error mapper used by all call sites
  - Best-effort operation documented as silent
Exceptions:
  - Best-effort background operations such as prefetch or analytics documented as non-critical
Full procedure and acceptance criteria: `qualityguard rules explain CNS-ERR-001`

## MSG-CLR-001 Empty states explain the situation and offer a next step
low | recommendation | fix risk low | autofix none | requires: none
Intent: A blank list with no explanation leaves users unsure whether the app is broken or whether they must act.
Checks:
  - Find empty-state rendering for lists, search results, history and dashboards
  - Check each empty state has a human-readable sentence about why it is empty
  - Check the empty state offers a next step when the user can create or change content
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue,arb,json,strings,xml}" | Identifiers: isEmpty, length == 0, emptyState, EmptyState, No results, ListView.builder with itemCount 0, ContentUnavailableView
FAIL when:
  - Orders screen shows nothing at all when the user has no orders, with no text or button to browse products
  - Search returns an empty list with no message, so the user cannot tell whether the query failed
PASS/ACCEPT when:
  - Empty lists and results show a plain explanation and a next step where relevant
  - Shared empty component with message and action
  - Empty state intentionally blank for a terminal state
Exceptions:
  - Screens where emptiness is the expected final state and no action applies, such as a fully read inbox
Full procedure and acceptance criteria: `qualityguard rules explain MSG-CLR-001`
