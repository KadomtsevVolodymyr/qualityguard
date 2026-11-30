# backend-error-handling: rule instructions

Generated from the rule registry. Do not edit by hand.

## BE-ERR-001 No internal details in client error responses
high | conditional | fix risk low | autofix none | requires: httpServer
Intent: Stack traces, SQL text and file paths in responses leak internals and aid attackers.
Checks:
  - Verify the global error handler maps exceptions to generic client messages and logs details server side.
Mode: ai-assisted. Look in: Error middleware and handlers: app.use((err, req, res, next)), @ExceptionFilter, @ControllerAdvice, exception_handler, ErrorHandler, error_middleware, rescue_from | Response writers that include error fields: res.status(500).json(, JsonResponse, res.json({ error, Response.error, stack, traceback, message: err.message
FAIL when:
  - res.status(500).json({ error: err.message, stack: err.stack }) reachable in production
  - Database driver error (SQL text, constraint names, table names) returned to the client
  - Absolute file paths or environment values included in the response body
PASS/ACCEPT when:
  - Error body has a stable code and generic message in production
  - Stack traces appear only in server logs
  - Generic message with error code and request id while details go to the logger
  - Detail fields gated by a debug setting that is off by default in production
  - Validation errors that list field names and constraint types but no internal values
Exceptions:
  - Development-only configurations.
Full procedure and acceptance criteria: `qualityguard rules explain BE-ERR-001`

## BE-ERR-002 Global handler for uncaught errors
low | recommendation | fix risk low | autofix none | requires: none | confirm: Project runs as a long-lived process (HTTP server, worker or daemon) rather than only as short-lived serverless invocations
Intent: Uncaught exceptions and rejected promises must be handled deliberately instead of leaving a half-alive process.
Checks:
  - Check that the process registers a top-level error handler that logs, reports and exits or recovers by an explicit policy.
Mode: ai-assisted. Look in: Node: process.on('uncaughtException'), process.on('unhandledRejection'); Python: sys.excepthook, asyncio exception handler; Go: panic recovery in main; JVM: Thread.setDefaultUncaughtExceptionHandler; .NET: AppDomain.UnhandledException | Framework defaults: NestJS, Express error middleware, FastAPI exception handlers, Spring @ControllerAdvice, ASP.NET UseExceptionHandler
FAIL when:
  - No uncaughtException or unhandledRejection handler and no framework default in effect
  - Handler swallows the error with no log entry
  - Handler logs and continues in an unknown state with no recovery policy
PASS/ACCEPT when:
  - Handler logs the error and exits or recovers according to a written policy
  - Unhandled rejection produces a log entry and a defined exit code
  - Framework-managed process-level handler that logs and exits
  - Process supervisor (systemd, Kubernetes restart policy) that restarts on crash with the error logged
  - Runtime that isolates each invocation (serverless)
Exceptions:
  - Serverless runtimes that manage process lifecycle themselves.
Full procedure and acceptance criteria: `qualityguard rules explain BE-ERR-002`

## BE-ERR-003 No silently swallowed errors
medium | conditional | fix risk low | autofix none | requires: none
Intent: Empty catch blocks and ignored return errors hide failures until data is already wrong.
Checks:
  - Search for empty catch blocks, discarded error returns and fire-and-forget promises without a handler.
Mode: ai-assisted. Look in: Empty catch blocks: catch {}, catch (e) {}, except: pass, except Exception: pass, if err != nil { } blocks, rescue => nil | Ignored results: discarded error returns (Go _ = f(), unawaited promises, .catch(() => {}), ignored Result or Either values, fire-and-forget async calls
FAIL when:
  - catch or except block that is empty or only pass, with no log and no rethrow
  - Promise created without await or .catch in request-handling code
  - Error return assigned to _ in code that writes data
PASS/ACCEPT when:
  - Each caught error is logged, rethrown or converted into an explicit result
  - Ignored errors carry a comment explaining why ignoring is safe
  - Best-effort cleanup such as closing an already closed handle, with a comment stating intent
  - catch block that increments a metric or logs at warn with the error attached
  - Intentional ignore of an error with a documented reason
Exceptions:
  - Best-effort cleanup such as closing an already closed handle.
Full procedure and acceptance criteria: `qualityguard rules explain BE-ERR-003`

## API-ERR-001 Consistent machine-readable error format
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Clients need one predictable error shape such as RFC 9457 problem details.
Checks:
  - Verify all error paths return the same envelope with type or code, message and optional field errors.
Mode: ai-assisted. Look in: Global error handlers and filters: exception filters, error middleware, @ControllerAdvice, exception_handler, problem+json, application/problem+json, RFC 9457, error envelopes with code or type fields | Ad-hoc error bodies: res.status(4xx).json({ error:, res.json({ message:, JsonResponse with error key, return Response with error dict
FAIL when:
  - Some routes return { error: string } and others return { message } for the same kind of failure
  - Error body missing a machine-readable code on a 4xx path
  - Framework default HTML or plain-text error page returned to an API client
PASS/ACCEPT when:
  - All non-2xx responses share one documented schema with code and message
  - Validation errors carry the same envelope with a field list
  - RFC 9457 problem details applied globally
  - Single envelope such as { error: { code, message, details } } used everywhere
  - Documented legacy version with its own format
Exceptions:
  - Third-party mandated formats on specific callbacks.
Full procedure and acceptance criteria: `qualityguard rules explain API-ERR-001`

## API-ERR-003 No HTTP 200 for failed operations
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Returning 200 with an error body hides failures from monitoring, caches and retry logic.
Checks:
  - Search handlers for success statuses paired with error payloads.
Mode: ai-assisted. Look in: Responses with success status and error payload: res.status(200) or res.json({ success: false, error }), return Ok(new { error }), ResponseEntity.ok with error body, { ok: false } payloads | Error branches in handlers that return 200 after catch blocks
FAIL when:
  - Handler returns status 200 with { success: false } on a failed write
  - Catch block sends 200 with an error message
PASS/ACCEPT when:
  - Failed operations return a 4xx or 5xx status
  - Per-item results in batch endpoints use 207 or a documented per-item status
  - GraphQL over HTTP returning 200 with errors array
  - Batch endpoint returning 207 with per-item status
  - Webhook receiver acknowledging receipt before async processing, with the failure logged
Exceptions:
  - GraphQL over HTTP, where partial errors are part of the protocol.
Full procedure and acceptance criteria: `qualityguard rules explain API-ERR-003`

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
