# net-token-refresh-concurrency: rule instructions

Generated from the rule registry. Do not edit by hand.

## NET-AUT-001 Single-flight token refresh
high | conditional | fix risk moderate | autofix none | requires: tokenSession, httpClient
Intent: Prevent parallel refresh calls invalidating each other.
Checks:
  - Verify concurrent 401 responses share one in-flight refresh.
Mode: runtime. Look in: HTTP client, interceptor and API layer files (**/{api,http,client,network,auth,session,token}*.{ts,tsx,js,dart,swift,kt,java}) | Identifiers: 401, Unauthorized, refreshToken, refresh(, interceptors.response, QueuedInterceptor, Authenticator (OkHttp), RequestInterceptor (Alamofire), Completer, inFlight, pendingRefresh
FAIL when:
  - Each 401 handler calls the refresh endpoint directly with no stored pending refresh
  - No lock, queue or shared future exists anywhere in the refresh path
  - Refresh is started inside a per-request loop over queued requests
PASS/ACCEPT when:
  - One stored in-flight refresh promise/future/completer is awaited by all callers
  - Refresh runs inside a serialized interceptor or authenticator
  - Mutex, lock or serial queue around the refresh call
  - OkHttp Authenticator, which OkHttp synchronizes per connection
  - Dio QueuedInterceptor or Alamofire RequestInterceptor with one refresh in progress
  - Shared refresh coordinator exposing a single guarded refresh method
Runtime check: Issue 5 or more concurrent requests while the access token is expired against a test backend; count calls to the refresh endpoint in server logs or a proxy. Expect exactly one refresh request.
Exceptions:
  - Servers allowing reusable refresh tokens, documented.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-001`

## NET-AUT-002 Queued requests replay after refresh
high | conditional | fix risk moderate | autofix none | requires: tokenSession, httpClient
Intent: Avoid dropping requests that raced a refresh.
Checks:
  - Check requests waiting on refresh are replayed with the new token.
Mode: ai-assisted. Look in: Same files as NET-AUT-001 (HTTP interceptors, auth client, refresh coordinator) | Identifiers: pending, queue, waiters, retryRequest, replay, resend, Completer, Continuation, withCheckedThrowingContinuation
FAIL when:
  - Held requests are completed with an error when refresh succeeds
  - Replayed request reuses the Authorization header value from the original attempt
  - No code path re-sends queued requests after refresh
PASS/ACCEPT when:
  - Queued requests are re-executed after refresh with the new token and resolve with their real response
  - Replay rebuilds headers from the current token store
  - Library retry that re-runs the original request through the adapter so it picks up the new token
  - Idempotent re-execution of a request builder function instead of a captured request object
Exceptions:
  - Requests marked non-replayable.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-002`

## NET-AUT-003 Refresh failure signs the user out cleanly
high | conditional | fix risk moderate | autofix none | requires: tokenSession, httpClient
Intent: Avoid loops and stuck screens when refresh is rejected.
Checks:
  - Check refresh failure clears session state once and navigates to sign-in.
Mode: runtime. Look in: Refresh failure branch in HTTP/auth layer (identifiers: invalid_grant, refreshFailed, onRefreshError, signOut, clearSession, logout, deleteToken) | Router or navigation calls to login or sign-in routes (go('/login'), navigate('SignIn'), router.replace, Navigator.pushAndRemoveUntil)
FAIL when:
  - Refresh failure triggers another refresh attempt
  - Tokens remain in storage after a rejected refresh
  - Sign-in navigation is dispatched on every failed request
  - Network timeouts during refresh sign the user out
PASS/ACCEPT when:
  - Rejected refresh clears tokens once and navigates to sign-in once
  - Network errors during refresh are surfaced as retryable and leave the session intact
  - Session state managed by a central auth store that emits a single signed-out event
  - Sign-out delegated to a platform auth SDK that already clears tokens
Runtime check: Make the refresh endpoint return invalid_grant. Expect one sign-out, empty token storage, one navigation to sign-in and no further refresh calls. Repeat with the refresh endpoint unreachable and expect the session to stay.
Exceptions:
  - Transient network failure during refresh.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-003`

## NET-AUT-004 Refresh loop guard
high | conditional | fix risk moderate | autofix none | requires: tokenSession, httpClient
Intent: Prevent refreshing on the refresh endpoint itself.
Checks:
  - Check the refresh call bypasses the 401 interceptor.
Mode: ai-assisted. Look in: 401 interceptor or authenticator code | Identifiers: refreshUrl, tokenUrl, /token, /refresh, skipAuth, isRefresh, _retry, retryCount, extra:, Authenticator, response.request.url
FAIL when:
  - Refresh endpoint responses with 401 re-enter the same refresh path
  - No check distinguishes the refresh request, so it can recurse
  - Original request is retried without any limit
PASS/ACCEPT when:
  - Refresh endpoint is excluded by URL or flag, or uses a client with no interceptor
  - Retried request carries a marker that prevents a second refresh
  - Refresh call made through a separate client instance with no auth interceptor
  - Retry flag stored on the request (for example a per-request extra or header marker)
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-004`

## NET-AUT-005 Proactive expiry handling
low | recommendation | fix risk trivial | autofix none | requires: tokenSession, httpClient
Intent: Reduce avoidable 401 round trips.
Checks:
  - Check token expiry is tracked and refresh triggered shortly before expiry with clock skew tolerance.
Mode: ai-assisted. Look in: Token storage and model files (identifiers: expiresAt, expires_in, exp, jwtDecode, decodeJwt, JWT.decode, expiry, isExpired, shouldRefresh) | Refresh scheduling code (Timer, setTimeout, Future.delayed, scheduled, proactive)
FAIL when:
  - Expiry is ignored and every request waits for a 401
  - Expiry compared to now without a margin, so requests fail in the last seconds
  - Proactive refresh bypasses the single-flight guard
PASS/ACCEPT when:
  - Expiry tracked with a margin of seconds before exp and skew tolerance
  - Proactive refresh shares the reactive refresh path
  - Expiry handled reactively only when tokens are opaque and expiry is unknown
  - Server-provided refresh hints used instead of local expiry
Exceptions:
  - Opaque tokens without readable expiry.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-005`

## NET-AUT-006 Refresh token rotation persisted atomically
high | conditional | fix risk moderate | autofix none | requires: tokenSession
Intent: Avoid losing a rotated refresh token.
Checks:
  - Check new refresh token is stored before the old one is discarded.
Mode: ai-assisted. Look in: Refresh response handling (identifiers: refresh_token, refreshToken, rotate, saveTokens, storeTokens, write, setItem, flutter_secure_storage, Keychain, EncryptedSharedPreferences, SecureStore) | Token storage wrappers in the auth layer
FAIL when:
  - Old refresh token is deleted before the new one is written
  - Write is fire-and-forget (not awaited) before continuing
  - Rotated token is kept only in memory
PASS/ACCEPT when:
  - New token persisted and awaited before the old one is discarded
  - Storage write failure leads to a defined sign-out or retry path
  - Single atomic update of the stored token pair
  - Server does not rotate refresh tokens (documented), so the old token stays valid
Exceptions:
  - Providers without rotation.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-006`

## NET-AUT-007 Refresh coordinated across processes
medium | recommendation | fix risk low | autofix none | requires: tokenSession, mobileApp
Intent: Avoid races between app, extensions and background workers.
Checks:
  - Check shared storage uses a lock or last-writer protection for token refresh.
Mode: ai-assisted. Look in: Extension and worker targets (iOS: *.appex, App Group identifiers, keychain access groups; Android: WorkManager, Service, ContentProvider, background isolates; Flutter: background_fetch, workmanager) | Token storage used by more than one process (identifiers: sharedUserDefaults, suiteName, appGroup, accessGroup, SharedPreferences, MultiProcess)
FAIL when:
  - Extension and main app both call the refresh endpoint
  - Shared store updated by two writers without a lock or version check
PASS/ACCEPT when:
  - One designated writer refreshes; others read
  - File lock or compare-and-set before writing refreshed tokens
  - Single process app with no extensions or background refresh
  - Only the main app refreshes tokens while extensions read the stored access token
Exceptions:
  - Apps with a single process.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-007`

## NET-AUT-008 Auth headers not leaked to third-party hosts
high | conditional | fix risk moderate | autofix none | requires: tokenSession, httpClient
Intent: Prevent bearer tokens going to foreign domains.
Checks:
  - Check interceptors attach auth only to first-party hosts.
Mode: ai-assisted. Look in: HTTP client construction and default headers (identifiers: Authorization, Bearer, defaultHeaders, BaseOptions, baseUrl, headers:, addHeader, setRequestHeader) | Interceptors and redirect settings (followRedirects, redirect, CheckedRedirect, maxRedirects)
FAIL when:
  - Bearer token added to every request regardless of target URL
  - URL taken from remote config or user input receives the token
  - Client follows cross-host redirects with Authorization kept
PASS/ACCEPT when:
  - Host check before attaching the token
  - Separate client for third-party SDKs with no auth header
  - Header attached only when the request host matches the API host
  - Documented partner host that receives the token by contract
Exceptions:
  - Documented partner hosts requiring the token.
Full procedure and acceptance criteria: `qualityguard rules explain NET-AUT-008`
