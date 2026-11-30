# net-retry-backoff-idempotency: rule instructions

Generated from the rule registry. Do not edit by hand.

## NET-RTY-001 Retries use exponential backoff
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Avoid hammering recovering servers.
Checks:
  - Verify retry loops grow delay exponentially instead of fixed or zero delay.
Mode: ai-assisted. Look in: Retry loops and policies (identifiers: retry, retries, maxRetries, attempt, backoff, delay, sleep, Future.delayed, Task.sleep, setTimeout in retry, RetryInterceptor, retryOnConnectionFailure, Retry-After) | HTTP client retry configuration (Dio RetryInterceptor, OkHttp interceptors, Alamofire RetryPolicy, axios-retry, ky, retry-policy options)
FAIL when:
  - Delay between attempts is a constant value
  - Retry loop calls the request again with no sleep
  - Delay computed but not applied to the next attempt
PASS/ACCEPT when:
  - Delay doubles or grows per attempt with a cap
  - Library exponential policy is set for the request
  - Library policy with exponential delay configured
  - Single immediate retry on connection reset, documented as deliberate
  - Linear backoff with a documented small attempt count
Runtime check: Point the client at a server that returns 503 for every request. Record timestamps of each attempt. Intervals should grow exponentially up to the configured cap.
Exceptions:
  - Single deliberate immediate retry on connection reset.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-001`

## NET-RTY-002 Backoff includes jitter
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Avoid synchronized retry storms across clients.
Checks:
  - Check randomized jitter is applied to retry delays.
Mode: ai-assisted. Look in: Backoff calculation code (identifiers: jitter, random, Random(), Math.random, SecureRandom, Double.random, Int.random, full jitter, decorrelated)
FAIL when:
  - Retry delay is exactly the same for every client and attempt
  - Random value generated once and reused for all attempts
PASS/ACCEPT when:
  - Random component applied per attempt
  - Jitter provided by a configured library option
  - Library policy with jitter enabled
  - Deterministic delays in test code only, excluded from production paths
Exceptions:
  - Deterministic delays required by a test harness only.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-002`

## NET-RTY-003 Retry attempts capped
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Prevent infinite retry loops.
Checks:
  - Check a maximum attempt count or deadline exists for every retry loop.
Mode: ai-assisted. Look in: Retry loops and policies (same identifiers as NET-RTY-001, plus maxAttempts, maxRetries, retryCount, while (true), recursive calls to the request function)
FAIL when:
  - while (true) or recursion around a network call with no counter or deadline
  - Retry counter reset inside the loop
PASS/ACCEPT when:
  - Attempt counter or deadline checked on each iteration
  - Final error surfaced to the caller after the limit
  - Library policy with a max attempt count
  - Retry bounded by an overall deadline (NET-TMO-003)
  - Manual retry control initiated by the user
Exceptions:
  - User-driven manual retry buttons.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-003`

## NET-RTY-004 Retry-After honored
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Respect server throttling instructions.
Checks:
  - Check 429 and 503 handling reads Retry-After before scheduling a retry.
Mode: ai-assisted. Look in: Status-code handling in HTTP layer (identifiers: 429, 503, Retry-After, retryAfter, Retry-After, RateLimit, retry-after-ms, Retry-After header parsing)
FAIL when:
  - 429 or 503 retried with the computed delay ignoring Retry-After
  - Retry-After header parsed but not applied
PASS/ACCEPT when:
  - Next attempt waits at least the Retry-After value
  - Both seconds and HTTP-date formats handled
  - Library policy that reads Retry-After natively
  - APIs documented never to send the header, with a fallback backoff
Exceptions:
  - Servers known never to send the header.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-004`

## NET-RTY-005 Only retry transient failures
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Avoid retrying errors that cannot succeed.
Checks:
  - Check retries exclude 4xx client errors except 408 and 429.
Mode: ai-assisted. Look in: Retry predicate or condition functions (identifiers: shouldRetry, isRetryable, retryIf, retryOn, statusCode >= 500, 408, 429, DioExceptionType, SocketException, URLError, IOException)
FAIL when:
  - Retry applies to every error including 400, 401, 403 and 404
  - Retry predicate returns true for all exceptions
PASS/ACCEPT when:
  - Only 408, 429, 5xx and transient network errors retried
  - Client errors surfaced without retry
  - Predicate that retries all 5xx and selected 4xx codes with a documented reason
  - Auth refresh that retries once after 401 (NET-AUT-004)
Exceptions:
  - Auth refresh flow retrying once after 401.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-005`

## NET-RTY-006 Non-idempotent requests not blindly retried
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Prevent duplicate orders, charges or posts.
Checks:
  - Check POST and PATCH retries require an idempotency mechanism.
Mode: ai-assisted. Look in: Retry policies that include POST, PATCH or PUT (identifiers: method: 'POST', post(, .post, retryMethods, retryOn, idempotent, safeMethods) | Mutation service and repository files (create, submit, checkout, pay, order, send)
FAIL when:
  - POST or PATCH retried on timeout or 5xx without an idempotency key
  - Generic retry interceptor applied to all methods
PASS/ACCEPT when:
  - Mutations retried only with a stable idempotency key
  - Non-idempotent mutations fail once and surface the error
  - Endpoints documented as naturally idempotent (PUT with full replacement, DELETE by id)
  - Retry limited to GET and HEAD requests
Exceptions:
  - Server endpoints documented as naturally idempotent.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-006`

## NET-RTY-007 Idempotency key per logical operation
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Make retries of one user action safe.
Checks:
  - Check mutation requests send a stable idempotency key reused across retries.
Mode: ai-assisted. Look in: Mutation request builders (identifiers: Idempotency-Key, idempotencyKey, idempotency_key, uuid, UUID(), Uuid().v4, randomUUID, crypto.randomUUID, requestId, clientRequestId) | Retry wrappers around mutations
FAIL when:
  - Key or UUID generated inside the retry loop so each attempt differs
  - Mutation sent with no idempotency key at all
  - Same key reused across distinct user actions
PASS/ACCEPT when:
  - Key generated before the first attempt and passed into every retry
  - New key per distinct action
  - Key stored on the queued operation and reused on each replay
  - Backend that does not support idempotency keys, with a documented alternative such as conditional requests
Exceptions:
  - Backends without idempotency support, with a documented alternative.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-007`

## NET-RTY-008 Duplicate-tap submission guard
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Prevent double submissions from fast repeated taps.
Checks:
  - Check submit actions are disabled or deduplicated while in flight.
Mode: ai-assisted. Look in: Submit button and form handlers (identifiers: onPressed, onClick, onTap, onSubmit, handleSubmit, submit(, isSubmitting, isLoading, disabled, debounce, throttle, mutex)
FAIL when:
  - Submit handler sends a request on every tap with no in-flight state
  - Disabled flag set after the request completes instead of before
PASS/ACCEPT when:
  - In-flight flag disables the control or short-circuits the handler
  - Debounce or lock prevents overlap
  - Button disabled while submitting state is true
  - Form library isSubmitting guard
  - Counter or toggle actions that are meant to repeat
Exceptions:
  - Intentionally repeatable actions such as incrementing a counter.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-008`

## NET-RTY-009 Retry layers not stacked
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Avoid multiplicative retries across client layers.
Checks:
  - Check interceptors, SDKs and wrappers do not each retry the same call.
Mode: ai-assisted. Look in: HTTP client construction and interceptor lists (Dio interceptors, OkHttp addInterceptor/retryOnConnectionFailure, Alamofire RequestInterceptor, axios interceptors, fetch wrappers) | SDK wrappers around HTTP calls and retry options in generated API clients
FAIL when:
  - Interceptor retries and a repository-level retry both wrap the same request
  - Generated client retry plus application retry for one call
PASS/ACCEPT when:
  - Exactly one layer owns retry for each request type
  - Other layers set to no retry
  - Layers with disjoint failure scopes, such as an SDK retrying only its own internal socket reconnect
  - Single retry layer documented as the owner of the policy
Exceptions:
  - Layers with documented disjoint failure scopes.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-009`

## NET-RTY-010 Offline mutation queue is durable
medium | recommendation | fix risk low | autofix none | requires: httpClient, localPersistence
Intent: Keep queued writes across app restarts.
Checks:
  - Check queued offline mutations persist to storage and replay with idempotency keys.
Mode: ai-assisted. Look in: Offline queue code (identifiers: offlineQueue, pendingWrites, outbox, syncQueue, queued, pendingMutations, WorkManager, BGTaskScheduler, background_sync) | Storage used for the queue (Hive, Isar, sqflite, Drift, Room, Core Data, SharedPreferences, AsyncStorage, IndexedDB, localStorage)
FAIL when:
  - Queue lives only in a memory list
  - Replay sends mutations with a new key each time
  - Item removed from the queue before the server confirms it
PASS/ACCEPT when:
  - Queue written to durable storage on enqueue
  - Replay keeps key and deletes item only on success
  - Offline writes disabled by product decision, documented
  - Queue held in a database with transactional enqueue and dequeue
Exceptions:
  - Apps that explicitly disallow offline writes.
Full procedure and acceptance criteria: `qualityguard rules explain NET-RTY-010`

## DLC-SYN-003 Offline replay of queued writes does not repeat side effects on the server
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: A replayed queued write that already reached the server must not create a second order, message or charge.
Checks:
  - Find the offline queue: stored operations, their identifiers and the replay loop
  - Check each queued write carries a client-generated id or idempotency key that is stable across replays
  - Check a replay after a lost response updates the existing record instead of creating another
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: pendingOps, outbox, queue, replay, syncQueue, WorkManager enqueue, idempotencyKey, clientId, clientRequestId
FAIL when:
  - Queued order creation is replayed after a timeout and the server creates a second order with no dedupe key
  - Queued message send is retried without an id, so the recipient sees it twice
PASS/ACCEPT when:
  - Queued writes carry a stable id and replay converges to one server-side record
  - Client-generated id deduplicated server-side
  - Status fetched before replay
Exceptions:
  - Queues that only contain idempotent updates such as set-to-value writes
Full procedure and acceptance criteria: `qualityguard rules explain DLC-SYN-003`
