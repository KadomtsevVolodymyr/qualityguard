# backend-resilience: rule instructions

Generated from the rule registry. Do not edit by hand.

## BE-TMO-001 Timeouts on outbound HTTP calls
high | conditional | fix risk low | autofix none | requires: httpClient
Intent: A call without a timeout can hang a worker forever and cascade into an outage.
Checks:
  - Verify every outbound HTTP or RPC client sets connect and total timeouts rather than relying on library defaults of infinity.
Mode: ai-assisted. Look in: HTTP clients: fetch, axios, got, node-fetch, requests, httpx, urllib, aiohttp, OkHttpClient, HttpClient, URLSession, net/http Client, reqwest, Faraday, Guzzle | Timeout settings: timeout, connectTimeout, readTimeout, AbortSignal.timeout, timeoutSeconds, httpx.Timeout, http.Client{Timeout:, Dio BaseOptions connectTimeout, gRPC deadline
FAIL when:
  - fetch or requests.get with no timeout or AbortSignal
  - HttpClient or http.Client created with zero timeout and used for external calls
  - Timeout set only on connect but not on total or read
PASS/ACCEPT when:
  - Every outbound call has a bounded connect and total timeout set directly or via a shared factory
  - Timeout errors are caught and handled
  - Shared client factory with timeout applied to all callers
  - Deadline or context with timeout passed to each gRPC call
  - Long-lived streaming connection with heartbeat liveness, documented
Exceptions:
  - Long-lived streaming connections with heartbeat-based liveness.
Full procedure and acceptance criteria: `qualityguard rules explain BE-TMO-001`

## BE-TMO-002 Statement timeouts on database queries
low | recommendation | fix risk low | autofix none | requires: sqlDatabase
Intent: Runaway queries hold connections and locks and starve other requests.
Checks:
  - Check that the pool or session configures a statement or query timeout suitable for request paths.
Mode: ai-assisted. Look in: Connection pool setup: pg Pool options, statement_timeout, idle_in_transaction_session_timeout, SQLAlchemy connect_args, Prisma datasource, knex pool afterCreate, HikariCP, MySQL max_execution_time, session SET commands | Infrastructure: ALTER ROLE ... SET statement_timeout, parameter groups, Terraform database parameter blocks
FAIL when:
  - Pool created with no statement timeout and no role-level default
  - Request-path query can run unbounded because no timeout is configured anywhere
PASS/ACCEPT when:
  - Request-path connections have a bounded statement timeout
  - Batch jobs use an explicit, higher, documented limit
  - statement_timeout set on the role or database in infrastructure code
  - Per-query timeout wrapper on request paths
  - Separate analytics connection with a documented higher limit
Exceptions:
  - Offline analytics connections.
Full procedure and acceptance criteria: `qualityguard rules explain BE-TMO-002`

## BE-RTY-001 Bounded retries with backoff and jitter
medium | conditional | fix risk low | autofix none | requires: httpClient
Intent: Immediate unbounded retries amplify an outage into a retry storm.
Checks:
  - Inspect retry loops and client configs for a maximum attempt count, exponential backoff and jitter.
Mode: ai-assisted. Look in: Retry configuration: retry, retries, maxRetries, attempts, backoff, retryDelay, tenacity, backoff library, Polly, resilience4j, axios-retry, urllib3 Retry, retryablehttp, Retry-After handling | Hand-written loops: while/for loops around fetch, request or client calls with sleep or setTimeout
FAIL when:
  - while (true) retry loop around a call with no attempt limit
  - Fixed-delay retry with no backoff or jitter
  - Retry with a constant short delay and many attempts across many clients
PASS/ACCEPT when:
  - Attempt count is finite and delays grow with random jitter
  - Retry budget or circuit breaker stops repeated failures
  - Retries delegated to a managed queue with its own backoff and redrive policy
  - Resilience library configured with max attempts, exponential backoff and jitter elsewhere in the code
  - Single attempt with no retry
Exceptions:
  - Retries performed by a managed queue with its own backoff policy.
Full procedure and acceptance criteria: `qualityguard rules explain BE-RTY-001`

## BE-RTY-002 Retry only idempotent operations
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Retrying a non-idempotent write after a timeout can create duplicate charges or records.
Checks:
  - Check that automatic retries cover only safe methods or calls protected by idempotency keys.
Mode: ai-assisted. Look in: Retry configuration with method filters: retryOn, retry_on_methods, allowed methods in urllib3 Retry, axios-retry retryCondition, Polly predicates, resilience4j retry predicates | Idempotency keys: Idempotency-Key header, idempotency_key, requestId sent with POST/PATCH calls
FAIL when:
  - Retry policy covers all methods including POST, and a timed-out POST to a payment or create endpoint is retried
  - Generic retry wrapper around create or charge calls with no idempotency key
PASS/ACCEPT when:
  - Automatic retries only cover safe or idempotent methods
  - Non-idempotent writes send an idempotency key that the server stores and replays
  - Retries restricted to GET, HEAD and PUT-by-design calls
  - Non-idempotent call sent with an idempotency key honored by the callee
  - Write that is naturally idempotent (set a value to a fixed state)
Exceptions:
  - Operations proven idempotent by design, such as setting a value.
Full procedure and acceptance criteria: `qualityguard rules explain BE-RTY-002`

## BE-RTY-003 Circuit breaker or bulkhead for unreliable dependencies
medium | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Isolating a failing dependency keeps the rest of the service responsive.
Checks:
  - Check that high-volume calls to flaky third parties use a circuit breaker, bulkhead or concurrency cap.
Mode: ai-assisted. Look in: Circuit breaker and bulkhead libraries: opossum, resilience4j, Polly, pybreaker, gobreaker, sony/gobreaker, Hystrix, semaphore or pool limits around clients | Concurrency caps on client calls: p-limit, Semaphore, asyncio.Semaphore, worker pool sizes, max connections on HTTP agents
FAIL when:
  - High-volume call to a flaky third-party API with no breaker, cap or timeout-based isolation
  - A slow dependency can exhaust the shared thread or connection pool for unrelated endpoints
PASS/ACCEPT when:
  - Dependency has a breaker or concurrency cap that fails fast when open
  - Failure degrades only the dependent feature and recovers automatically
  - Circuit breaker in a shared client factory
  - Concurrency limit or semaphore on a client with low volume
  - Service mesh outlier detection configured in infrastructure code
Exceptions:
  - Low-volume dependencies with no latency-sensitive callers.
Full procedure and acceptance criteria: `qualityguard rules explain BE-RTY-003`

## BE-CNC-001 No unsynchronised shared mutable state in handlers
high | conditional | fix risk moderate | autofix none | requires: httpServer | confirm: Handlers run concurrently in one process (threads, async tasks, goroutines or a shared worker pool)
Intent: Module-level mutable variables used by handlers cause cross-request data leaks and races.
Checks:
  - Search for mutable globals, singletons holding request data and non-thread-safe caches used from handlers.
Mode: ai-assisted. Look in: Module-level mutable variables: top-level let/var/list/dict/map assignments, static mutable fields, module globals, package-level var in Go | Singletons and caches: @Singleton, module-scope Map, lru caches, global request/user context holders
FAIL when:
  - Module-level dict or list appended to or mutated inside a handler with user-specific values
  - Global variable storing current user, tenant or request object read by other handlers
  - Non-thread-safe cache mutated from concurrent handlers with no lock
PASS/ACCEPT when:
  - Per-request data lives in local variables or request-scoped context
  - Shared mutable state is guarded by a lock, atomic or concurrent collection
  - Read-only config loaded once at startup
  - Thread-safe connection pool or cache designed for concurrent use
  - Request-scoped context (AsyncLocalStorage, contextvars, request-scoped DI)
Exceptions:
  - Read-only configuration loaded at startup.
Full procedure and acceptance criteria: `qualityguard rules explain BE-CNC-001`

## BE-CNC-002 Optimistic locking for concurrent record updates
low | recommendation | fix risk moderate | autofix none | requires: none | confirm: Application updates records that more than one user, request or process can modify at the same time
Intent: Read-modify-write without a version check silently loses concurrent updates.
Checks:
  - Check that updates to contended records use a version column, ETag or conditional update.
Mode: ai-assisted. Look in: Update paths: UPDATE statements, ORM save/update/merge calls, findOneAndUpdate, PATCH/PUT handlers, repository update methods | Version fields: version, row_version, etag, updated_at used in WHERE clauses, @Version, lock_version, optimistic lock annotations
FAIL when:
  - Read-modify-write on a contended record with an unconditional UPDATE by primary key
  - Update handler ignores rows-affected and returns success after a zero-row update
  - No version, ETag or lock check on a record editable by several actors
PASS/ACCEPT when:
  - Update statement includes a version or etag predicate and conflicts return 409 or 412
  - Concurrent-edit conflict is tested or handled by retry with reload
  - Version column checked in the WHERE clause with rows-affected = 0 treated as conflict
  - Pessimistic locking with SELECT ... FOR UPDATE inside a transaction
  - Single atomic SQL update or upsert expression
Exceptions:
  - Append-only data and single-writer records.
Full procedure and acceptance criteria: `qualityguard rules explain BE-CNC-002`

## BE-RATE-002 Bounded concurrency and memory per request
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Project has handlers or jobs that export, report, import or otherwise process datasets that can grow large
Intent: Requests that load whole datasets into memory can crash the process under moderate load.
Checks:
  - Check export, report and import handlers for streaming, chunking or hard caps.
Mode: ai-assisted. Look in: Export and import handlers: csv, xlsx, pdf report generators, /export, /download, /import routes, bulk upload parsers | Unbounded reads: findAll, .all(), .toArray(), fetchall(), readAll, list without limit, reading a whole file into a buffer
FAIL when:
  - Export loads the full table into a list and then serializes it
  - Import reads the full uploaded file into memory and parses it at once with no cap
  - Report endpoint with no limit or pagination on an unbounded collection
PASS/ACCEPT when:
  - Data is streamed or chunked so peak memory does not grow with row count
  - A documented maximum is enforced and returns 413 or 422 when exceeded
  - Database cursor or streamed query feeding a streaming writer
  - Chunked import with commit per batch
  - Hard documented maximum row count enforced before loading
Exceptions:
  - Datasets with a documented small maximum.
Full procedure and acceptance criteria: `qualityguard rules explain BE-RATE-002`

## BE-CFG-001 Fail fast on invalid configuration
low | recommendation | fix risk low | autofix none | requires: none
Intent: Missing or malformed configuration should stop startup, not surface as runtime errors later.
Checks:
  - Verify required environment values are parsed and validated at boot with clear error messages.
Mode: ai-assisted. Look in: Environment reads: process.env, os.environ, os.Getenv, System.getenv, ProcessInfo.processInfo.environment, Platform.environment, dotenv, pydantic BaseSettings, zod env schemas, @nestjs/config, Viper | Config bootstrap files: main, server, app entry points, config/ directory
FAIL when:
  - Required setting read as process.env.X and used without a presence check, so a missing value yields undefined at runtime
  - Numeric or URL settings parsed with no validation, e.g. Number(env.PORT) with no NaN check
  - Startup succeeds with an empty secret or default credential for a required setting
PASS/ACCEPT when:
  - Boot-time schema fails with a message naming each missing or invalid key
  - Optional settings have documented safe defaults in one place
  - Schema validation library (zod, pydantic, envalid, Joi, class-validator) that runs at import or startup
  - Framework config validation that fails boot on missing keys
  - Optional settings with a safe documented default (for example PORT falling back to 3000) while required secrets are validated at startup
Exceptions:
  - Optional settings with documented safe defaults.
Full procedure and acceptance criteria: `qualityguard rules explain BE-CFG-001`

## BE-TIME-001 Store and compute timestamps in UTC
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Project persists timestamps in a database, file or message payload
Intent: Local-time storage breaks across daylight saving shifts and server moves.
Checks:
  - Check that persisted timestamps use UTC types and that conversion occurs only at presentation.
Mode: ai-assisted. Look in: Column and field types: timestamp without time zone, DATETIME (MySQL), TIMESTAMP vs TIMESTAMPTZ, DateTime without offset, LocalDateTime, datetime.now() without tz, Date() columns used for instants | Write paths: now(), new Date(), datetime.now(), LocalDateTime.now(), time.Now().Local(), NOW() in SQL, default CURRENT_TIMESTAMP
FAIL when:
  - Instant written with datetime.now() or LocalDateTime.now() into a column without timezone
  - Conversion to local time before persisting
  - Stored instant depends on server locale or timezone setting
PASS/ACCEPT when:
  - Instants are stored as UTC timestamptz or UTC-normalized values
  - Tests cover a daylight saving boundary for any local-time logic
  - timestamptz column with the driver returning UTC instants
  - Calendar date column (DATE) for dates without a time
  - Local schedule stored with an explicit IANA zone id
Exceptions:
  - Calendar dates and recurring local-time schedules stored with an explicit zone.
Full procedure and acceptance criteria: `qualityguard rules explain BE-TIME-001`

## BE-CACHE-001 Cache entries have TTL and invalidation
medium | conditional | fix risk low | autofix none | requires: none | confirm: Project keeps an application-level cache (in-process, Redis, Memcached or similar) of data whose source of truth lives elsewhere
Intent: Caches without expiry or invalidation serve stale data indefinitely.
Checks:
  - Verify each cache write sets a TTL and writes to the source invalidate or update the entry.
Mode: ai-assisted. Look in: Search cache clients and wrappers: redis, ioredis, memcache, lru-cache, node-cache, cachetools, functools.lru_cache, Caffeine, Guava CacheBuilder, IMemoryCache, Rails.cache, go-cache | Search cache set and put calls, e.g. .set(, .setex(, .put(, cache.set, Set( in cache paths
FAIL when:
  - Cache set call with no TTL argument and no default TTL in the client configuration
  - Source record is updated or deleted with no corresponding cache delete, update or version bump
  - Cache has no expiry and no invalidation path for a mutable entity
PASS/ACCEPT when:
  - Every cache write sets a TTL that is either explicit or inherited from a documented default
  - Each mutating handler invalidates or rewrites the affected cache keys
  - Stale lifetime is documented in code comments, config or docs
  - Content-addressed or immutable entries keyed by a hash of their content
  - Cache with a bounded maximum size and eviction policy that also sets a TTL in its constructor
  - Versioned keys where the version changes on every source update
Exceptions:
  - Immutable content addressed by hash.
Full procedure and acceptance criteria: `qualityguard rules explain BE-CACHE-001`

## BE-CACHE-002 Cache stampede protection on hot keys
medium | recommendation | fix risk moderate | autofix none | requires: none | confirm: Project caches keys that are read by many concurrent requests and whose recomputation is expensive (database query or remote call)
Intent: Simultaneous expiry of a hot key sends a burst of identical expensive queries to the database.
Checks:
  - Check hot keys use request coalescing, jittered TTLs or stale-while-revalidate.
Mode: ai-assisted. Look in: Cache read-through helpers: getOrSet, getOrCompute, memoize, cache.get with fallback loader, @Cacheable, remember(), read-through wrappers | Fixed TTL constants and expiry arguments at cache write sites
FAIL when:
  - Hot read-through key with a fixed TTL and a loader that issues an expensive query on each miss with no coalescing
  - Many identical loader calls in logs or code paths triggered by one expiry event
PASS/ACCEPT when:
  - Loader calls for a key are coalesced or the TTL is jittered or refreshed before expiry
  - Hot keys are low traffic or the loader is cheap
  - Single-flight or promise-deduplication wrapper around the loader
  - Randomized TTL offset applied at write time
  - Background refresh before expiry (refresh-ahead)
Exceptions:
  - Low-traffic keys.
Full procedure and acceptance criteria: `qualityguard rules explain BE-CACHE-002`

## BE-STRM-001 Stream large responses instead of buffering
medium | recommendation | fix risk moderate | autofix none | requires: httpServer | confirm: Endpoints return files, exports or result sets that can exceed a few megabytes
Intent: Buffering large files or result sets in memory raises latency and risks out-of-memory crashes.
Checks:
  - Check file downloads and large exports use streaming with backpressure.
Mode: ai-assisted. Look in: File responses: res.sendFile, res.download, fs.readFile before send, StreamingResponse, FileResponse, send_file, Response with bytes, ResponseEntity<byte[]>, http.ServeContent, io.ReadAll in handlers | Streaming primitives: createReadStream piped to response, StreamingResponse with generator, Flux, Readable pipe, io.Copy to response writer
FAIL when:
  - readFile or read() of a large file into a buffer followed by a single send
  - Export builds the full CSV string in memory before responding
PASS/ACCEPT when:
  - Large bodies use streams or generators so memory stays flat
  - Downloads are served from storage through pre-signed URLs
  - Pre-signed storage URL returned to the client
  - Streaming response with pipe or generator
  - Response with a documented small maximum size
Exceptions:
  - Responses with a small bounded size.
Full procedure and acceptance criteria: `qualityguard rules explain BE-STRM-001`

## TPS-RES-003 AI model API failures fall back to a usable experience
medium | conditional | fix risk low | autofix none | requires: aiProvider
Intent: An AI model request that times out, is rate limited or returns an error must not block the feature the user came to use.
Checks:
  - Find calls to AI model providers and their timeout, retry and error branches
  - Check the feature has a non-AI fallback or a clear unavailable state with the rest of the screen still usable
  - Check rate-limit responses are handled with a wait or a message, not an infinite spinner
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,py,go}" | Identifiers: openai, anthropic, messages.create, generateContent, gemini, ollama, bedrock, vertexai, 429, rate limit, timeout
FAIL when:
  - Summary spinner runs forever when the model times out and the whole article screen stays blank
  - A 429 response is retried immediately in a loop without backoff
PASS/ACCEPT when:
  - AI failures show a bounded, clear state and leave the rest of the feature usable
  - Template fallback clearly labelled
  - AI section hidden with a message while the rest of the screen works
Exceptions:
  - Features whose sole purpose is the AI output, documented with an explicit unavailable message
Full procedure and acceptance criteria: `qualityguard rules explain TPS-RES-003`

## CST-AIU-001 AI model calls have per-user limits and output size caps
high | recommendation | fix risk moderate | autofix none | requires: aiProvider
Intent: Unbounded AI API calls from a public endpoint can generate large unplanned spend from a single user or a loop.
Checks:
  - Find AI provider calls and the endpoints or jobs that trigger them
  - Check each has a max output token setting and an input size limit
  - Check there is a per-user or per-tenant quota, rate limit or budget check before the call
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,py,go,rb,php,java,kt,swift}" | Identifiers: max_tokens, maxOutputTokens, max_completion_tokens, messages.create, generateContent, chat.completions.create, rateLimit, quota, budget
FAIL when:
  - Public chat endpoint forwards any input length and sets no max_tokens, so one request can produce a very long completion
  - Retry loop calls the model on every failure with no cap
PASS/ACCEPT when:
  - AI calls have bounded sizes and a quota that stops runaway usage
  - Quota middleware before the AI call
  - Fixed max_tokens with truncation handled
Exceptions:
  - Internal tools with a single trusted user and a documented budget
Full procedure and acceptance criteria: `qualityguard rules explain CST-AIU-001`
