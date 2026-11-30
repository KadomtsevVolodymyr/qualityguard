# net-timeouts-cancellation: rule instructions

Generated from the rule registry. Do not edit by hand.

## NET-TMO-001 Connect timeout configured
low | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Prevent requests hanging forever on dead networks.
Checks:
  - Verify the HTTP client sets an explicit connect timeout.
Mode: ai-assisted. Look in: HTTP client construction (identifiers: connectTimeout, connectionTimeout, timeoutIntervalForRequest, timeoutInterval, URLSessionConfiguration, OkHttpClient.Builder, connectTimeout(, Timeout, BaseOptions, axios.create, timeout:, AbortSignal.timeout, http.Client, HttpClient)
FAIL when:
  - Client created with no timeout option and the platform default is unbounded
  - Connect timeout set to zero or infinity
PASS/ACCEPT when:
  - Finite connect timeout set on the client or request
  - Value documented and shared through a factory
  - Platform default that is documented as bounded in the chosen client
  - Client factory that sets the timeout for every instance
  - Browser fetch where the caller can pass an AbortSignal and no request is long-lived or critical to a user journey
Exceptions:
  - Clients wrapping a platform default that is already bounded.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-001`

## NET-TMO-002 Receive timeout configured
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Bound the wait for response bytes.
Checks:
  - Verify a receive or read timeout is set on the client or per request.
Mode: ai-assisted. Look in: Same HTTP client configuration files as NET-TMO-001 (identifiers: receiveTimeout, readTimeout, socketTimeout, timeoutIntervalForRequest, readTimeout(, timeout:, signal)
FAIL when:
  - No receive timeout on a client used for normal requests
  - Receive timeout set to an unbounded value
PASS/ACCEPT when:
  - Finite receive timeout on the client or request
  - Streaming endpoints explicitly excluded with a heartbeat
  - Long-lived streaming endpoint with a heartbeat and a documented inactivity timeout
  - Shared client factory with a receive timeout
Exceptions:
  - Long-lived streaming endpoints with heartbeat.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-002`

## NET-TMO-003 Overall request deadline
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Cap total time of a request including redirects and retries.
Checks:
  - Check for a total deadline across attempts, not only per-attempt timeouts.
Mode: ai-assisted. Look in: Overall deadline helpers (identifiers: deadline, totalTimeout, withTimeout, timeout(, Future.timeout, AbortSignal.timeout, CancellationToken, withDeadline, Task.timeout, context.WithTimeout) | Retry loops that wrap a request (see NET-RTY-001 and NET-RTY-003)
FAIL when:
  - Only per-attempt timeouts exist and retries can run for minutes
  - Retry loop has no outer time limit
PASS/ACCEPT when:
  - Outer timeout or deadline bounds the complete operation
  - Deadline value passed into each attempt
  - Per-operation deadline enforced by an outer timeout around the retry loop
  - Background job with its own scheduler limit
Exceptions:
  - Background sync jobs with their own scheduler timeout.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-003`

## NET-TMO-004 Upload timeout scaled to payload
low | recommendation | fix risk trivial | autofix none | requires: httpClient, fileUpload
Intent: Avoid failing large uploads with short fixed timeouts.
Checks:
  - Check upload requests use progress-aware or size-scaled timeouts.
Mode: ai-assisted. Look in: Upload code (identifiers: upload, multipart, MultipartFile, FormData, putObject, PUT with Content-Length, uploadTask, URLSessionUploadTask, MultipartBody, progress, onUploadProgress)
FAIL when:
  - Large file upload uses the default short request timeout
  - No progress feedback or size-based timeout for large payloads
PASS/ACCEPT when:
  - Timeout proportional to size or reset on progress
  - Clear error when the upload times out
  - Resumable upload SDK (tus, S3 multipart) managing timeouts
  - Progress-based inactivity timeout
Exceptions:
  - Uploads delegated to a resumable upload SDK.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-004`

## NET-TMO-005 Cancel requests on screen exit
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Stop wasted work and stale callbacks when users leave a screen.
Checks:
  - Verify in-flight requests are cancelled or ignored when the owning screen or scope is disposed.
Mode: ai-assisted. Look in: Screen or view model disposal hooks (identifiers: dispose, onDispose, onCleared, deinit, onDestroy, ngOnDestroy, componentWillUnmount, useEffect cleanup, CancelToken, CancellationToken, AbortController, Job.cancel, Task cancel, ViewModelScope)
FAIL when:
  - Request started in a screen without any cancel or disposed check
  - setState or view model update after dispose from a request callback
PASS/ACCEPT when:
  - AbortController, CancelToken or scope cancellation in the dispose path
  - Mounted or disposed check before updating state
  - Request tied to a coroutine or task scope cancelled with the owner
  - Results ignored with a mounted or disposed flag
Exceptions:
  - Fire-and-forget analytics or writes that must complete.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-005`

## NET-TMO-006 Cancel superseded search requests
medium | recommendation | fix risk low | autofix none | requires: httpClient, editableTextInput
Intent: Prevent out-of-order responses overwriting newer results.
Checks:
  - Check typeahead or filter requests cancel or discard earlier in-flight calls.
Mode: ai-assisted. Look in: Search or typeahead code (identifiers: search, query, debounce, onChanged, onTextChange, textChanged, filter, autocomplete, typeahead, switchMap, flatMapLatest, distinctUntilChanged)
FAIL when:
  - Every keystroke request is awaited and rendered in arrival order
  - Older response can overwrite newer results
PASS/ACCEPT when:
  - Previous request cancelled or ignored when a new query starts
  - Only the latest query id is rendered
  - switchMap or flatMapLatest style operator
  - Debounce plus cancel of the previous request
  - Request id compared before rendering
Exceptions:
  - Server-side ordered streams.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-006`

## NET-TMO-007 Cancellation not treated as error
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Avoid error toasts and crash reports for user-initiated cancellation.
Checks:
  - Check cancellation exceptions are distinguished from failures in handlers and logging.
Mode: ai-assisted. Look in: Error handlers and logging around HTTP calls (identifiers: catch, on Error, DioExceptionType.cancel, CancelledException, AbortError, CancellationException, NSURLErrorCancelled, OperationCanceledException, Sentry.captureException, crashlytics.recordError)
FAIL when:
  - Cancelled request shows an error snackbar or dialog
  - Cancellation exception reported to crash or error tracking as a failure
PASS/ACCEPT when:
  - Cancellation checked and ignored in the error path
  - Cancellation logged at debug level only or not at all
  - Telemetry that intentionally records cancellations as a separate event
  - Handler that ignores cancellation through a shared error mapper
Exceptions:
  - Telemetry that intentionally counts cancellations.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-007`

## NET-TMO-008 Timeout error distinguishable
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Let UI offer retry guidance specific to timeouts.
Checks:
  - Check timeout failures map to a distinct error type or code.
Mode: ai-assisted. Look in: Error mapping code (identifiers: TimeoutException, SocketTimeoutException, DioExceptionType.connectionTimeout, receiveTimeout, URLError.timedOut, NSURLErrorTimedOut, ETIMEDOUT, AbortError, Failure, ApiError, NetworkError, errorType)
FAIL when:
  - Timeouts map to the same generic error as HTTP 500
  - Timeout exception is not caught and shows raw platform text
PASS/ACCEPT when:
  - Distinct timeout error with its own message
  - Timeout separated from server and offline errors
  - Single generic network error type that carries a timeout flag
  - Apps with one error screen by design, documented
Exceptions:
  - Apps with a single generic error screen by design.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-008`

## NET-TMO-009 Connectivity-aware failure handling
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Avoid blind requests while offline.
Checks:
  - Check offline state is detected or the failure is mapped to an offline message.
Mode: ai-assisted. Look in: Connectivity code (identifiers: connectivity_plus, Connectivity, NWPathMonitor, ConnectivityManager, NetworkCapabilities, navigator.onLine, online, offline event, reachability, isOffline) | Error mapping for SocketException, URLError.notConnectedToInternet, NoConnectionError
FAIL when:
  - Offline failure shows a generic error with no recovery path
  - Requests fired repeatedly while the device has no network
PASS/ACCEPT when:
  - Offline state shown and cleared on reconnect
  - Offline errors mapped to a dedicated message
  - Offline error mapped to an offline message with retry
  - App that must attempt requests on captive networks, documented
Exceptions:
  - Apps that must attempt requests on captive networks.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-009`

## NET-TMO-010 Timeouts for third-party SDK calls
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Keep SDK-initiated calls from blocking user flows.
Checks:
  - Check blocking awaits on third-party SDK network calls are bounded by a timeout.
Mode: ai-assisted. Look in: Calls to third-party SDK network APIs awaited on user-facing paths (identifiers: await, Future, .then, async, runBlocking, sdk., Purchases., Analytics., Auth., Sentry., login, signIn, fetchRemoteConfig)
FAIL when:
  - Startup or sign-in waits on an SDK network call with no timeout
  - UI blocked indefinitely on an SDK response
PASS/ACCEPT when:
  - SDK call wrapped with a timeout and a fallback
  - Non-critical SDK work run in the background
  - SDK call run as fire-and-forget telemetry
  - SDK documented with an internal bounded timeout
Exceptions:
  - SDKs documenting internal bounded timeouts.
Full procedure and acceptance criteria: `qualityguard rules explain NET-TMO-010`

## TPS-RES-004 Map and location provider outage keeps address entry possible
medium | conditional | fix risk low | autofix none | requires: httpClient | confirm: App uses a map or geocoding provider for input or display
Intent: When maps or geocoding are down, users must still be able to enter an address manually and complete the flow.
Checks:
  - Find map tiles, places autocomplete and geocoding calls and their error branches
  - Check the address form remains usable with manual entry when the provider fails
  - Check the map view shows a placeholder rather than a blank or broken layout
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,vue}" | Identifiers: GoogleMap, MapKit, MKMapView, Mapbox, Leaflet, places autocomplete, geocode, Geocoder, CLGeocoder, PlacesClient
FAIL when:
  - Checkout waits for the place lookup to succeed before showing the address form
  - Map area collapses to zero height with no message when tiles fail to load
PASS/ACCEPT when:
  - Manual entry works and the map area shows a placeholder when the provider fails
  - Manual entry always available
  - Placeholder with retry for the map view
Runtime check: Block the map and geocoding endpoints, open the address step and try to complete it with manual entry.
Exceptions:
  - Apps where map display is the product and no alternative is meaningful, with a clear message
Full procedure and acceptance criteria: `qualityguard rules explain TPS-RES-004`
