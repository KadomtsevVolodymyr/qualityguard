# observability-readiness: rule instructions

Generated from the rule registry. Do not edit by hand.

## OBS-LOG-001 Structured logs
medium | conditional | fix risk low | autofix none | requires: structuredLogging
Intent: Free-text logs are hard to query and alert on at scale.
Checks:
  - Check production logging emits structured records with level, timestamp, message and context fields.
Mode: ai-assisted. Look in: logger setup: winston, pino, structlog, logging.config with a JSON formatter, zap, logrus, slog, Serilog, log4j2 JSON layout | plain output calls in server code: console.log, print, fmt.Println, System.out.println in request paths | log format settings in environment config (LOG_FORMAT, log.format)
FAIL when:
  - Production logs are free-text lines with no fields
  - Logger uses a text formatter in the production configuration
PASS/ACCEPT when:
  - Production logger emits JSON or key-value records with level, timestamp, message and context
  - Platform wrapper that structures plain output, such as cloud runtime JSON log ingestion
  - CLI tools with human-only output (per exceptions)
Runtime check: Send one request to an instance using the production configuration and confirm each log line parses as JSON and carries the required fields.
Exceptions:
  - CLI tools with human-only output.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-LOG-001`

## OBS-LOG-002 No secrets or personal data in logs
high | conditional | fix risk moderate | autofix none | requires: structuredLogging
Intent: Logs are widely accessible and long-lived, so secrets and personal data in them become leaks.
Checks:
  - Search logging calls and request loggers for tokens, passwords, full card or personal fields and check redaction.
Mode: ai-assisted. Look in: request loggers: morgan, pino-http, request logging middleware, access log formats | logging calls that receive request, response or user objects: logger.info(req, JSON.stringify(req), logger.info(user | sensitive key names in logs: authorization, cookie, password, token, secret, card, cvv, ssn, email, phone | redaction config: pino redact paths, logger filters, Serilog destructuring masks, log scrubbing middleware
FAIL when:
  - Authorization header, password or payment card field is written to logs by a request logger
  - Whole user or request object is logged with no redaction
PASS/ACCEPT when:
  - Sensitive fields are omitted or redacted by the logging code or by global redaction config
  - Explicitly pseudonymised identifiers (per exceptions)
  - Global redaction middleware or logger filter that masks these keys before output
Runtime check: Send a request containing a bearer token, a password field and a test card number, then inspect the log output and confirm none of the values appear.
Exceptions:
  - Explicitly pseudonymised identifiers.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-LOG-002`

## OBS-LOG-003 Appropriate log levels and production default
low | recommendation | fix risk trivial | autofix conditional | requires: structuredLogging
Intent: Debug-level production logs inflate cost and bury important events.
Checks:
  - Check production defaults to info or above and levels match event severity.
Mode: ai-assisted. Look in: level settings: LOG_LEVEL, log.level, logging.level, level: 'debug', logLevel in config files per environment | debug or trace calls in request paths | error-level calls in code paths that handle expected client errors such as validation failures or 404s
FAIL when:
  - Production default level is debug or trace
  - Expected client errors such as validation failures are logged at error level on every request
PASS/ACCEPT when:
  - Production default is info or above, and log levels match event severity
  - Temporary, documented debugging window (per exceptions)
  - Level set by an environment variable that production sets to info
Exceptions:
  - Temporary documented debugging windows.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-LOG-003`

## OBS-LOG-004 Request correlation identifiers in logs
informational | conditional | fix risk low | autofix none | requires: httpServer
Intent: Without correlation IDs it is impractical to follow a request across logs and services.
Checks:
  - Check each request gets an ID that is logged, returned in a header and propagated downstream.
Mode: ai-assisted. Look in: request id middleware: request-id, X-Request-Id, X-Correlation-Id, requestId, correlationId | context propagation: AsyncLocalStorage, contextvars, MDC, ThreadLocal, context.Context values, logger child or scope | trace identifiers from traceparent used as correlation IDs | outbound client code that adds the ID header
FAIL when:
  - Log lines for one request carry no shared identifier
  - ID is generated but not returned in responses or forwarded downstream
PASS/ACCEPT when:
  - Each request has an ID that appears in every log line, the response header and outbound calls
  - Trace ID from tracing middleware used as the correlation ID
  - Batch jobs that use job IDs instead (per exceptions)
  - Absence of correlation identifiers is OPTIONAL unless users must report errors by reference or the system spans several services
Runtime check: Send one request, collect all log lines it produces, and confirm they share one ID that also appears in the response header.
Exceptions:
  - Batch jobs using job IDs instead.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-LOG-004`

## OBS-LOG-005 Log volume guarded against error loops
medium | recommendation | fix risk moderate | autofix none | requires: structuredLogging
Intent: A tight failure loop can produce gigabytes of identical log lines and cost money.
Checks:
  - Check retry loops and polling code rate-limit or sample repeated error logs.
Mode: ai-assisted. Look in: retry and polling loops: while loops with sleep, setInterval, retry helpers, reconnect loops | logging inside catch blocks in those loops | rate limit, sampling or dedup helpers around logging | backoff settings in retry configuration
FAIL when:
  - Retry loop logs the same error on every iteration with no backoff
  - Polling loop logs an error on each tick while a dependency stays down
PASS/ACCEPT when:
  - Repeated errors are throttled, backed off or logged once with a count
  - Low-throughput service where repeated logs do not add meaningful cost (per exceptions)
  - Logging pipeline that deduplicates or samples repeated lines
Runtime check: Make a dependency fail permanently in a test environment, count log lines per minute, and confirm the output stays bounded.
Exceptions:
  - Low-throughput services.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-LOG-005`

## OBS-TRC-001 Trace context propagation
medium | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Broken trace context hides where latency and errors originate across services.
Checks:
  - Check W3C traceparent is accepted and forwarded on outbound HTTP, RPC and messages.
Mode: ai-assisted. Look in: trace headers: traceparent, tracestate, X-Cloud-Trace-Context, x-b3-traceid | propagation code: propagator extract and inject, OpenTelemetry context APIs, W3C trace context helpers | auto-instrumentation setup loaded before the app starts | queue or message publish code and its header or attribute fields
FAIL when:
  - Inbound traceparent is ignored and outbound calls drop trace headers
  - Queue messages carry no trace context
PASS/ACCEPT when:
  - Inbound context is extracted, and outbound HTTP, RPC and message publishing inject W3C traceparent
  - Auto-instrumentation that propagates context for the libraries in use
  - Single-process applications (per exceptions)
Runtime check: Send a request with a known traceparent, follow one downstream call, and confirm the trace ID is forwarded.
Exceptions:
  - Single-process applications.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-TRC-001`

## OBS-TRC-002 Trace sampling and cost controls
low | optional | fix risk moderate | autofix none | requires: none | confirm: Project uses distributed tracing
Intent: Tracing everything is expensive while tracing nothing hides rare failures.
Checks:
  - Check sampling strategy keeps errors and slow requests and bounds volume.
Mode: ai-assisted. Look in: sampler config: ParentBased, TraceIdRatioBased, OTEL_TRACES_SAMPLER, OTEL_TRACES_SAMPLER_ARG | tail sampling or collector config in the repository | custom sampler classes and sample_rate settings
FAIL when:
  - Production sampler is always-on with no limit
  - Sampler drops errors along with routine traces
PASS/ACCEPT when:
  - Production sampler bounds volume and keeps error and slow traces
  - Collector tail sampling configured outside the repository and documented
  - Low-volume services (per exceptions)
Exceptions:
  - Low-volume services.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-TRC-002`

## OBS-MET-001 Request rate, error and duration metrics
informational | recommendation | fix risk low | autofix none | requires: httpServer
Intent: Basic RED metrics enable alerting and capacity analysis.
Checks:
  - Check rate, errors and latency histograms exist for each service endpoint group.
Mode: ai-assisted. Look in: metrics libraries: prom-client, prometheus_client, micrometer, OpenTelemetry metrics, StatsD clients | metric names: http_requests_total, http_request_duration_seconds, request_count, error_count, latency histograms | metrics endpoints: /metrics, metrics exporters in server bootstrap | gateway or platform metrics configuration
FAIL when:
  - No request count, error or latency metric exists for the HTTP layer
  - Only average latency is recorded, with no histogram or percentile
PASS/ACCEPT when:
  - Rate, error and duration metrics exist per endpoint group and are exported
  - Managed gateway or platform that provides these metrics automatically
  - Short-lived jobs that report through logs (per exceptions)
  - Absence of request metrics is OPTIONAL unless the repository states an operational requirement or SLO
Runtime check: Send requests to a test instance and confirm the metrics output contains the rate, error and duration series.
Exceptions:
  - Short-lived jobs reporting through logs.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-MET-001`

## OBS-MET-002 No unbounded metric label cardinality
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: User IDs or URLs as labels explode time series count and cost.
Checks:
  - Check metric labels use bounded values such as route templates rather than raw paths or IDs.
Mode: ai-assisted. Look in: metric label calls: .labels({, labels(, tags:, attributes:, withLabelValues | label values from request data: req.path, req.url, request.url, userId, user_id, requestId, email, orderId | route template usage in middleware (route pattern, matched route)
FAIL when:
  - A label value is a raw URL path or a user identifier
  - A label is built from a request ID or a timestamp
PASS/ACCEPT when:
  - Labels take bounded values such as route templates, status classes and enum values
  - Debug-only metrics with short retention (per exceptions)
  - Cardinality limits enforced by the metrics backend
Exceptions:
  - Debug metrics with short retention.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-MET-002`

## OBS-HLT-001 Separate liveness and readiness endpoints
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Using one check for both causes needless restarts or traffic to unready instances.
Checks:
  - Check liveness reports process health and readiness reports ability to serve.
Mode: ai-assisted. Look in: health routes: /health, /healthz, /livez, /readyz, /ready, /status | probe definitions in manifests: livenessProbe, readinessProbe, startupProbe in Kubernetes YAML, Helm templates, Cloud Run or ECS health check config | health middleware: terminus, healthcheck packages, actuator health groups
FAIL when:
  - Liveness probe calls a database or other dependency
  - Same endpoint serves liveness and readiness with dependency checks in both
PASS/ACCEPT when:
  - Liveness reflects process health only, readiness reflects ability to serve, and manifests use the matching paths
  - Platform with a single combined health concept (per exceptions)
  - Managed platform health check configured by the platform itself
Runtime check: In a test environment, stop the database and confirm liveness keeps returning 200 while readiness returns non-200, with no restart loop.
Exceptions:
  - Platforms with a single combined health concept.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-HLT-001`

## OBS-HLT-002 Readiness reflects critical dependencies carefully
medium | recommendation | fix risk moderate | autofix none | requires: httpServer
Intent: Readiness that checks every optional dependency can take the whole fleet out of service at once.
Checks:
  - Check readiness verifies only dependencies required to serve and uses timeouts.
Mode: ai-assisted. Look in: readiness handler code and its dependency checks: db ping, SELECT 1, redis PING, broker connection checks | timeouts around checks: Promise.race, context.WithTimeout, asyncio.wait_for, withTimeout | status values such as degraded, partial or ok in health responses
FAIL when:
  - Readiness fails when an optional third-party or analytics dependency is down
  - A dependency check in readiness has no timeout
PASS/ACCEPT when:
  - Readiness checks only required dependencies with timeouts, and optional failures are reported as degraded
  - Service that cannot serve any request without a single dependency (per exceptions)
  - Shallow readiness by documented decision
Runtime check: Make an optional dependency unreachable in a test environment and confirm readiness still returns 200 with a degraded status.
Exceptions:
  - Services useless without a single dependency.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-HLT-002`

## OBS-SHD-001 Graceful shutdown on SIGTERM
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Process is long-lived: HTTP server, worker, consumer or daemon
Intent: Abrupt termination drops in-flight requests and corrupts jobs.
Checks:
  - Check the process handles SIGTERM by stopping new work and finishing in-flight work within a deadline.
Mode: ai-assisted. Look in: signal handlers: SIGTERM, SIGINT, process.on('SIGTERM'), signal.signal, signal handling in Go signal.Notify, Runtime shutdown hooks | shutdown calls: server.close, app.close, stop consumer, graceful shutdown functions | terminationGracePeriodSeconds and stop timeout settings in Kubernetes or container config
FAIL when:
  - No SIGTERM handling, so the process exits immediately with requests in flight
  - Shutdown handler exits without waiting for in-flight work
PASS/ACCEPT when:
  - SIGTERM stops new work, drains in-flight work within a deadline, and exits before the platform kill timeout
  - Framework that handles SIGTERM drain by default and is configured to do so
  - Stateless idempotent batch jobs (per exceptions)
Runtime check: Start a slow request, send SIGTERM to the process, and confirm the request completes with 200 before the process exits.
Exceptions:
  - Stateless idempotent batch jobs.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-SHD-001`

## OBS-SHD-002 Shutdown releases pools and flushes telemetry
low | recommendation | fix risk low | autofix none | requires: none | confirm: Process is long-lived: HTTP server, worker, consumer or daemon
Intent: Unflushed logs, traces and open connections are lost or leaked at exit.
Checks:
  - Check shutdown closes pools, consumers and flushes buffered telemetry.
Mode: ai-assisted. Look in: shutdown calls: pool.end, db.close, client.disconnect, consumer.close, producer.flush, disconnect, closeAsync, dispose | telemetry flush calls: sdk.shutdown, tracerProvider.shutdown, Sentry.close, logger flush, meterProvider.shutdown | shutdown code in the shared bootstrap module or the entry point
FAIL when:
  - Buffered telemetry is never flushed on shutdown
  - Connection pool or producer is never closed on shutdown
PASS/ACCEPT when:
  - Shutdown closes pools and consumers and flushes telemetry providers before the process exits
  - Serverless functions with platform-managed teardown (per exceptions)
  - Exit handlers in a shared bootstrap module that the entry point uses
  - Process exit closes connections when no in-flight work can be lost
Exceptions:
  - Serverless functions.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-SHD-002`

## OBS-ALR-001 Alerts are actionable and linked to runbooks
medium | recommendation | fix risk moderate | autofix none | requires: none
Intent: Noisy or unowned alerts get ignored during real incidents.
Checks:
  - Check alert definitions have severity, owner and a runbook or first-response note.
Mode: ai-assisted. Look in: alert rule files: *.rules.yml, alerts.yml, prometheus rule groups, alertmanager config | infrastructure alert definitions: terraform datadog_monitor, cloudwatch alarm resources, grafana alert provisioning files | alert labels and annotations: severity, owner, team, runbook_url, runbook | docs or runbook directories referenced by alert links
FAIL when:
  - A paging alert has no owner, no severity or no runbook reference
  - An alert has no defined response step and fires on routine conditions
PASS/ACCEPT when:
  - Each page-worthy alert has severity, an owner and a runbook link that gives a first-response step
  - Runbook index maintained in another repository and linked by URL
  - Informational dashboards that do not page (per exceptions)
Human evidence needed: Alert list exported from the monitoring system when alerts are defined only in its UI rather than in the repository.
Exceptions:
  - Informational dashboards.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-ALR-001`

## OBS-ERR-001 Error reporting with release and environment tags
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Unreleased-tagged errors cannot be linked to the build that introduced them.
Checks:
  - Check the error tracker receives release version, environment and symbol or source map upload.
Mode: ai-assisted. Look in: error tracker init: Sentry.init, sentry_flutter, Bugsnag.start, Rollbar, Datadog error tracking, Crashlytics setup | release and environment options: release:, environment:, dist, SENTRY_RELEASE, APP_VERSION, GIT_SHA | release pipeline steps: sentry-cli releases, source map upload, dSYM or mapping upload | build metadata injected at build time (commit SHA, version)
FAIL when:
  - Error tracker is initialized with no release or environment value
  - Deployed service has no source map or symbol upload in the release pipeline
PASS/ACCEPT when:
  - Release and environment are set at initialization, and symbols or source maps are uploaded for each release
  - Provider that auto-tags release and environment from build metadata
  - Internal tools that rely on log-based monitoring (per exceptions)
Runtime check: Trigger a test error in a deployed build and confirm the event shows the release version, the environment and readable stack frames.
Exceptions:
  - Internal tools with log-based monitoring.
Full procedure and acceptance criteria: `qualityguard rules explain OBS-ERR-001`

## TPS-RES-001 Third-party SDK initialization failure does not stop app startup
high | conditional | fix risk low | autofix none | requires: analyticsSdk
Intent: An analytics, ads, crash or attribution SDK that fails to initialize must not crash or block the first screen.
Checks:
  - Find SDK initialization calls at app start: Firebase.initializeApp, Sentry.init, Mixpanel, Amplitude, Adjust, AppsFlyer, RevenueCat.configure, MobileAds.initialize
  - Check each call is wrapped so a thrown error or a failed config does not propagate to the root of the app
  - Check the first screen does not await an SDK init that can hang
Mode: ai-assisted. Look in: "**/main.{dart}" | "**/{main,App,Application,AppDelegate,SceneDelegate,index,_app,root}.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: initializeApp, Sentry.init, configure(, MobileAds.initialize, Mixpanel.initialize, Amplitude, runApp
FAIL when:
  - An analytics init throws on a missing config and the app exits before the splash screen
  - The first screen awaits an ads SDK init that never completes on a restricted network
PASS/ACCEPT when:
  - Optional SDK failures are caught and logged, and startup continues to the first screen
  - Optional SDK initialized after the first frame with try and logging
  - Hard requirement SDK documented as required
Runtime check: Launch the app with the SDK configuration removed or blocked at the network layer and confirm the first screen still appears.
Exceptions:
  - SDKs whose initialization is a hard requirement for the app to run, documented as such
Full procedure and acceptance criteria: `qualityguard rules explain TPS-RES-001`

## CST-EVQ-001 Analytics and log event queues have a size bound and drop policy
medium | recommendation | fix risk low | autofix none | requires: analyticsSdk
Intent: An offline analytics or log buffer without a bound grows until it exhausts storage or floods the upload on reconnect.
Checks:
  - Find local event or log queues that are persisted or kept in memory before upload
  - Check each has a maximum count or size and a defined drop policy
  - Check upload on reconnect is batched and does not send the entire backlog at once
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: eventQueue, pendingEvents, logBuffer, track(, logEvent, Queue<, ArrayList<Event>, Analytics.buffer, maxQueueSize
FAIL when:
  - Event array is appended to in memory with no limit and never flushed when the network is down
  - On reconnect, a week of queued events is sent in one request that exceeds the server limit
PASS/ACCEPT when:
  - Queues are bounded and upload is batched with a drop policy
  - SDK-managed bounded queue
  - Ring buffer with oldest-drop policy
Exceptions:
  - Apps where the analytics SDK manages its own bounded queue and the app adds no buffer
Full procedure and acceptance criteria: `qualityguard rules explain CST-EVQ-001`

## OBS-DBG-001 User-reportable errors show a short reference code for support
medium | conditional | fix risk low | autofix none | requires: none
Intent: Support cannot find the matching log entry for a user's complaint when the error screen gives no reference.
Checks:
  - Find user-facing error dialogs or screens for server and unexpected failures
  - Check the error includes a short reference generated from a request or correlation id
  - Check the reference is the one written to logs and error tracking, and it contains no personal data
Mode: ai-assisted. Look in: "**/*.{dart,ts,tsx,js,jsx,swift,kt,py,go}" | Identifiers: requestId, x-request-id, correlationId, traceId, eventId, showError, errorDialog, support code
FAIL when:
  - Generic 'Something went wrong' screen shows no identifier, so the support team cannot locate the failure
  - Request id is returned by the API but not shown to the user or logged alongside the error
PASS/ACCEPT when:
  - Unexpected failures display a reference that is also present in logs or error tracking
  - Error tracker event id shown
  - Support email with the request id copied
Exceptions:
  - Apps with no backend and no error tracking
Full procedure and acceptance criteria: `qualityguard rules explain OBS-DBG-001`

## OBS-FFL-001 Support screen shows active feature flags and build identity
low | conditional | fix risk low | autofix none | requires: none | confirm: App uses remote or local feature flags that change behavior
Intent: Without visible flag and build values, support cannot tell whether a reported bug comes from the build, the config or the flag state.
Checks:
  - Find feature flag clients and the places where their values are read
  - Check whether an about or support screen, or the diagnostics export, includes app version, build number, environment and the resolved flag values
  - Check the diagnostics contain no personal or secret data
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js,vue}" | Identifiers: remoteConfig.getValue, isFeatureEnabled, useFlag, LaunchDarkly, Statsig, Unleash, getBool, FeatureFlags, About, Version, packageInfo
FAIL when:
  - About screen shows only the marketing version and no build number, while flags decide the feature set
  - Diagnostics export includes the user email and session token
PASS/ACCEPT when:
  - Support diagnostics show version, build, environment and resolved flags without personal data
  - Version shown in about with flags in a support menu
  - Flags sent in error reports
Exceptions:
  - Apps with no feature flags and an about screen that shows the version
Full procedure and acceptance criteria: `qualityguard rules explain OBS-FFL-001`

## OBS-CRS-001 Uncaught asynchronous errors reach crash reporting in release builds
medium | conditional | fix risk low | autofix none | requires: analyticsSdk
Intent: A crash handler that covers only synchronous or framework errors misses failures in futures, isolates, promises and background callbacks.
Checks:
  - Find global error hooks: FlutterError.onError, PlatformDispatcher.onError, runZonedGuarded, window.onerror, unhandledrejection, Thread.setDefaultUncaughtExceptionHandler, Sentry or Crashlytics init
  - Check the async error path (promise rejections, isolate or zone errors) is also reported
  - Check the handler is installed before the first async work at startup
Mode: ai-assisted. Look in: "**/{main,index,App,_app,root}.{dart,ts,tsx,js,jsx,kt,swift}" | Identifiers: FlutterError.onError, PlatformDispatcher.instance.onError, runZonedGuarded, window.onerror, unhandledrejection, setDefaultUncaughtExceptionHandler, Sentry.init, Crashlytics
FAIL when:
  - Only FlutterError.onError is set, so exceptions thrown in a Future inside a repository never reach the crash tool
  - No unhandledrejection listener and no SDK auto-capture, so promise failures vanish in production
PASS/ACCEPT when:
  - Async and isolate errors reach the crash tool in release builds
  - SDK automatic capture documented
  - Zone wrapping runApp
Exceptions:
  - Apps that do no asynchronous work and have a crash SDK that covers all paths automatically, verified in the SDK documentation
Full procedure and acceptance criteria: `qualityguard rules explain OBS-CRS-001`
