# ux-offline-experience: rule instructions

Generated from the rule registry. Do not edit by hand.

## UX-OFF-001 Offline state is communicated
medium | conditional | fix risk low | autofix none | requires: httpClient
Intent: Tell users when failures are caused by lack of connectivity.
Checks:
  - Find connectivity detection (connectivity_plus, NWPathMonitor, ConnectivityManager, navigator.onLine) and network-error mapping (SocketException, URLError, IOException, TypeError from fetch)
  - Trace each failed request from the network layer to the message the user sees
  - Verify a failure caused by no connection shows wording that mentions connectivity or the network
Mode: ai-assisted. Look in: Dart: SocketException, DioException type connectionError, http ClientException, connectivity_plus, InternetConnectionChecker | Swift: URLError.notConnectedToInternet, NWPathMonitor, Reachability | Kotlin/Android: IOException, UnknownHostException, ConnectivityManager, NetworkCallback | Web/React: fetch TypeError, navigator.onLine, online and offline event listeners, axios network error handling | Error UI: SnackBar, Toast, error text, ErrorState widgets and their message strings
FAIL when:
  - Offline request failure shows Something went wrong or Unknown error with no connectivity hint
  - Exception from the network layer is caught and shown with its raw type name
PASS/ACCEPT when:
  - Offline failure maps to a connectivity-specific message or a root banner tied to connectivity events
  - Generic error text is used only for non-connectivity failures
  - Typed offline error from the repository rendered as No internet connection or equivalent text
  - Root banner shown when the device is offline and hidden when connectivity returns
Exceptions:
  - Apps that are fully local with no network calls
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-001`

## UX-OFF-002 Read access to cached content when offline
low | optional | fix risk high | autofix none | requires: localPersistence
Intent: Let users view previously loaded content without a connection.
Checks:
  - Identify which loaded content is safe to cache (lists, articles, profiles that are not sensitive)
  - Check previously loaded content is kept in local storage or an HTTP cache
  - Check the app renders cached content on launch or on navigation when the request fails
Mode: runtime. Look in: Dart: sqflite, drift, Hive, Isar, shared_preferences, dio_cache_interceptor, cached_network_image; repository read paths with cache fallback | Swift: Core Data, SwiftData, URLCache, NSCache, FileManager cache directories | Kotlin/Android: Room DAOs, DataStore, OkHttp Cache, cache-first repository flows | Web: IndexedDB, localStorage, Cache Storage API, service worker runtime caching (serviceWorkerPwa)
FAIL when:
  - Content screen shows a blank or error state offline even though the same content was loaded earlier in the session
  - Cache is written but never read on the failure path
PASS/ACCEPT when:
  - Previously loaded content renders offline with the cached values
  - Stale content is labeled where freshness matters
  - Repository that returns cached data on network failure with a visible stale indicator
  - Service worker runtime cache for web content with an offline fallback page
Runtime check: Load a content list while online, enable airplane mode, fully close and relaunch the app (or reload the page), open the same list. Pass when the previously loaded items render, with a stale or last-updated indicator where freshness matters. Fail when the screen shows only an error or an empty state.
Exceptions:
  - Content that must be live, such as prices, balances or stock levels
  - Sensitive content that policy forbids storing on the device
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-002`

## UX-OFF-003 Offline writes are queued or rejected explicitly
high | conditional | fix risk high | autofix none | requires: httpClient
Intent: Never silently lose user input made without connectivity.
Checks:
  - Trace each create and update action from the tap to the network call and its failure branch
  - Check a failed offline write is queued for retry or the user is told it did not save
  - Check queued items remain visible as pending until they succeed
Mode: ai-assisted. Look in: Write calls: POST, PUT, PATCH, DELETE in HTTP clients; repository save, create, update methods; Firestore or Supabase write calls | Queues: outbox, pending, syncQueue, retry, WorkManager or BGTaskScheduler jobs, sqflite or Room pending tables | Failure handling: catch blocks around writes that only log, showSnackBar on failure, setState error branches that clear the input
FAIL when:
  - Create or update failure is caught and only logged, and the entry disappears from the UI
  - Write fails offline and the input is cleared with no message and no queued copy
PASS/ACCEPT when:
  - Failed offline writes are stored in a pending queue shown in the UI
  - Failure keeps the input and reports that the save did not happen
  - Outbox table or queue persisted locally with a pending badge on the item
  - Failure message that keeps the entered data on screen and offers retry
Exceptions:
  - Apps that disable write controls when offline, with a visible explanation (see UX-OFF-005)
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-003`

## UX-OFF-004 Automatic recovery when connectivity returns
low | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Reduce manual retries after a connection drop.
Checks:
  - Find screens that show an error or offline state after a request failed
  - Check connectivity regain is observed (connectivity listener, app resume, or a timed retry) and triggers a reload or retry
  - Check automatic retry does not duplicate writes
Mode: runtime. Look in: Connectivity: connectivity_plus onConnectivityChanged, NWPathMonitor, NetworkCallback onAvailable, window online event, navigator.onLine | Lifecycle: AppLifecycleState.resumed, scenePhase active, ON_RESUME, visibilitychange | Data refetch: react-query refetchOnReconnect, Riverpod or Bloc retry on reconnect, retry or backoff helpers
FAIL when:
  - Screen stays in the offline error state after connectivity returns and offers no retry
  - Automatic retry resubmits a create or payment request
PASS/ACCEPT when:
  - Screen refreshes or shows a retry action after connectivity returns
  - Automatic retries are limited to reads or guarded writes
  - Retry button shown on the error state with a clear label
  - Central data layer that refetches on reconnect and stops retrying after a bounded number of attempts
Runtime check: Open a screen that loads data, enable airplane mode, trigger a refresh so the request fails, then disable airplane mode without touching the screen. Pass when the screen reloads or shows a retry control within a few seconds of connectivity returning. Confirm that no write action was sent twice.
Exceptions:
  - Screens where automatic retry is unsafe, such as payments or irreversible actions, which must ask the user
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-004`

## UX-OFF-005 Offline-disabled actions explain why
low | conditional | fix risk low | autofix conditional | requires: httpClient
Intent: Avoid unexplained disabled controls when offline.
Checks:
  - Find controls disabled or hidden because of connectivity state (isOnline checks, connectivity flags, disabled attributes tied to network)
  - Check an explanation is visible to the user near the control or on a banner
  - Check the control re-enables when connectivity returns
Mode: ai-assisted. Look in: Flags: isOnline, isConnected, hasNetwork, offline, navigator.onLine, connectivity state providers or stream builders | Controls: onPressed: isOnline ? ... : null, disabled={!isOnline}, .disabled(!isOnline), enabled: isOnline on buttons | Explanations: Tooltip, helper text, banner or snackbar text tied to offline state
FAIL when:
  - Button is disabled while offline with no text, tooltip or banner explaining why
  - Disabled offline state is cached and does not update when connectivity returns
PASS/ACCEPT when:
  - Disabled or hidden offline controls have a visible explanation
  - Enabled state is derived from the live connectivity value
  - Button disabled while offline with helper text Available when you are back online
  - Control hidden while offline with a banner on the screen explaining why
Exceptions:
  - Controls that are removed from the screen with an obvious offline banner explaining the absence
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-005`

## UX-OFF-006 Slow-network progress feedback
low | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Keep users informed during slow transfers like uploads and downloads.
Checks:
  - Find long transfers: uploads, downloads, large sync or export jobs
  - Check progress (determinate or indeterminate) or elapsed feedback is shown while they run
  - Check large transfers can be cancelled
Mode: ai-assisted. Look in: Dart: Dio onSendProgress or onReceiveProgress, http StreamedRequest, LinearProgressIndicator, CancelToken | Swift: URLSessionTask progress, ProgressView, URLSessionDownloadTask cancel | Kotlin/Android: OkHttp progress interceptors, WorkManager progress, LinearProgressIndicator, call.cancel | Web: XMLHttpRequest upload.onprogress, fetch streams, AbortController, progress elements
FAIL when:
  - Large upload or download shows only a spinner with no progress and no way to cancel
  - Transfer runs with no visible state while it takes several seconds
PASS/ACCEPT when:
  - Long transfers show determinate or indeterminate progress and can be cancelled
  - Progress reflects the transfer state bound to the request
  - Progress shown by a shared transfer manager that the screen observes
  - System background transfer with a visible progress notification
Exceptions:
  - Requests that complete in well under a second
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-006`

## UX-OFF-007 Distinguish server errors from connectivity errors
low | conditional | fix risk low | autofix conditional | requires: httpClient
Intent: Give accurate guidance when the server rather than the device is the problem.
Checks:
  - Inspect error mapping from HTTP status codes, timeouts and socket or network exceptions into user messages
  - Verify messages differ for offline, timeout, and server (5xx) failures
  - Check raw exception text, status codes and stack traces are not shown to the user
Mode: ai-assisted. Look in: Dart: DioExceptionType (connectionTimeout, receiveTimeout, badResponse), SocketException, TimeoutException, Failure or Result types | Swift: URLError codes (timedOut, notConnectedToInternet, cannotFindHost), HTTPURLResponse statusCode mapping | Kotlin/Android: SocketTimeoutException, HttpException code(), sealed Result or Error classes | Web/React: fetch response.status checks, AbortError, axios error.response, error boundary messages
FAIL when:
  - Every network failure shows the same message, including offline and 500 responses
  - Raw exception text or HTTP status is displayed to the user
PASS/ACCEPT when:
  - Offline, timeout and 5xx failures show distinct, plain-language messages
  - No raw exception text reaches the UI
  - Typed error enum with offline, timeout and server cases each mapped to its own localized message
  - Generic message that is shown only for failures the app cannot categorize
Exceptions:
  - Apps with a single backend error taxonomy that is intentionally hidden by design, where the single message is accurate for every failure
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-007`

## UX-OFF-008 Uploads survive transient failure
medium | optional | fix risk high | autofix none | requires: fileUpload
Intent: Avoid forcing users to restart a large upload after a brief drop.
Checks:
  - Check upload code for retry, resume or chunked behavior
  - Check the upload state is kept when the connection drops (partial progress, upload session id, pending file reference)
  - Check the user sees the final state: success, failure or still pending
Mode: ai-assisted. Look in: Dart: MultipartFile, FormData with Dio, upload retry or backoff wrappers, file_picker result used in upload, background_downloader or workmanager upload | Swift: URLSession uploadTask, background URLSession configuration, retry logic around upload | Kotlin/Android: WorkManager upload workers, OkHttp MultipartBody, retry policies | Web: FormData with fetch or XHR, tus-js-client, Firebase or Supabase storage upload methods, retry helpers
FAIL when:
  - A dropped upload fails and the user must reselect the file and start over with no retry
  - Upload state is cleared on failure and the screen shows no final outcome
PASS/ACCEPT when:
  - Interrupted uploads retry or resume, and their pending status is visible
  - Final success or failure is shown after completion
  - Upload through a resumable SDK that resumes from the last offset
  - Background upload task that retries until success and reports status
Exceptions:
  - Small payloads that finish in a single request below a few kilobytes
Full procedure and acceptance criteria: `qualityguard rules explain UX-OFF-008`

## INT-BGU-001 Transfers interrupted by backgrounding resume or report their real state
high | conditional | fix risk low | autofix none | requires: httpClient
Intent: Uploads, downloads and exports that stop when the app is backgrounded must not show a false completion or sit silently at a percentage.
Checks:
  - Find long transfers and exports: file uploads, media downloads, report generation, bulk sync
  - Check whether the transfer uses a background-capable session: URLSession background configuration, WorkManager, background fetch, or a service worker
  - Check that on return the UI shows the real state: completed, paused with resume, or failed with retry
Mode: runtime. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: URLSessionConfiguration.background, WorkManager, OneTimeWorkRequest, dio.download, uploadTask, FileUpload, navigator.serviceWorker, export, downloadFile
FAIL when:
  - A video upload stops when the app is backgrounded and on return the progress shows 100% with Uploaded, although the final chunk never reached the server
  - An export is started, the app is backgrounded, the file never arrives and no message appears
PASS/ACCEPT when:
  - Transfers resume or show paused or failed state with retry, and completion is reported only when the server confirmed it
  - Background-capable session with completion notification
  - Resumable upload that restores progress on return
Runtime check: Start a large upload or export, background the app for a minute, return, and compare the displayed state with the server result.
Exceptions:
  - Transfers that complete in a few seconds
Full procedure and acceptance criteria: `qualityguard rules explain INT-BGU-001`
