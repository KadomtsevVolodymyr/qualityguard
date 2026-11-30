# rest-api-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## API-PAG-001 Collection endpoints are paginated
high | conditional | fix risk moderate | autofix none | requires: httpServer, listEndpoints
Intent: Returning unbounded collections degrades performance as data grows.
Checks:
  - Verify every list endpoint accepts page or cursor parameters and returns a bounded page.
Mode: ai-assisted. Look in: Route definitions returning arrays: app.get routes returning find()/findAll() results, @Get on controller methods returning List<T>, def list_ views without pagination, paginate( usage, LIMIT in SQL | Pagination params: page, per_page, pageSize, limit, offset, cursor, after, before, next_token, PageRequest, pagination helpers
FAIL when:
  - GET /items returns all rows from find({}) with no limit or cursor
  - List endpoint accepts a page parameter but the query ignores it and returns everything
PASS/ACCEPT when:
  - Every list endpoint returns a bounded page with a page or cursor token for the next one
  - Shared repository or query helper that always applies a page size
  - Collection with a hard small maximum documented in the schema (enumerated settings)
Exceptions:
  - Lists with a hard small maximum such as enumerated settings.
Full procedure and acceptance criteria: `qualityguard rules explain API-PAG-001`

## API-PAG-002 Maximum page size is enforced server-side
high | conditional | fix risk low | autofix none | requires: httpServer, listEndpoints
Intent: A client-supplied limit parameter must be capped or one request can pull the whole table.
Checks:
  - Check the limit parameter has a default and an enforced ceiling.
Mode: ai-assisted. Look in: Limit parsing: req.query.limit, request.query_params.get('limit'), @Query('limit'), limit = int(, parseInt(req.query.limit, pageSize from query, Math.min( or min( calls on the limit value | Framework pagination options: max_page_size in DRF, pagination ceilings in Spring Pageable max page size, Laravel paginate caps
FAIL when:
  - limit taken from the query string and passed straight to the query with no ceiling
  - Missing limit means no LIMIT clause at all
PASS/ACCEPT when:
  - Default and maximum are enforced server-side, and values above the ceiling are clamped or rejected
  - Clamp to a server maximum such as min(limit, 100)
  - Reject values above the maximum with 400
  - Framework max page size setting
Exceptions:
  - Internal batch export APIs authenticated as service accounts.
Full procedure and acceptance criteria: `qualityguard rules explain API-PAG-002`

## API-PAG-003 Deterministic ordering for pagination
medium | conditional | fix risk moderate | autofix none | requires: httpServer, listEndpoints
Intent: Paging over unordered or non-unique sort keys duplicates or skips items between pages.
Checks:
  - Check paginated queries include a unique tiebreaker such as the primary key in ORDER BY.
Mode: ai-assisted. Look in: Sort clauses: ORDER BY, .orderBy(, .sort(, order_by(, sort: { in ORM queries, OrderBy in Spring Data, Sort.by( | Cursor and keyset code: cursor encoding, after_id, WHERE (created_at, id) > (...), keyset helpers
FAIL when:
  - ORDER BY created_at with pagination and no id tiebreaker on a column with duplicates
  - Offset pagination with no ORDER BY at all
PASS/ACCEPT when:
  - Every paginated query orders by a sort key plus a unique tiebreaker
  - Sort on a unique key only
  - Composite cursor encoding (sort value, id)
  - Single page result that never paginates
  - Endpoint returning a bounded single result that never paginates
Exceptions:
  - Result sets under a single page.
Full procedure and acceptance criteria: `qualityguard rules explain API-PAG-003`

## API-PAG-004 Cursor pagination for large or fast-changing data
medium | recommendation | fix risk moderate | autofix none | requires: httpServer, listEndpoints
Intent: Deep offset pagination is slow and unstable on large mutable collections.
Checks:
  - Check endpoints over large tables use keyset or cursor pagination instead of unbounded OFFSET.
Mode: ai-assisted. Look in: Offset pagination: OFFSET, .offset(, skip(, skip=, page * size, Pageable with page numbers, offset query param | Large tables: table size hints in migrations or docs, collections with append-heavy writes (events, logs, messages, transactions)
FAIL when:
  - Unbounded OFFSET on an append-heavy table with no depth cap
  - Page depth parameter accepted with no upper limit on a large collection
PASS/ACCEPT when:
  - Large or mutable collections use cursor or keyset pagination
  - Offset depth is capped and documented
  - Keyset pagination with indexed sort columns
  - Offset depth capped by a documented maximum
  - Small reference tables
Exceptions:
  - Small tables or UIs that need random page jumps with bounded depth.
Full procedure and acceptance criteria: `qualityguard rules explain API-PAG-004`

## API-PAG-005 Avoid mandatory total counts on large collections
low | optional | fix risk moderate | autofix none | requires: httpServer, listEndpoints
Intent: Exact COUNT queries over large tables are expensive and often unneeded.
Checks:
  - Check whether list responses force an exact total and whether a has-more flag suffices.
Mode: ai-assisted. Look in: Total counts: COUNT(*), count(), countDocuments, .count() on queries, totalCount, total, totalPages, total_count, X-Total-Count header | Has-more signals: hasMore, has_next, nextCursor, next_token
FAIL when:
  - Every list request runs a full COUNT(*) over a large table to build a total the client does not show
PASS/ACCEPT when:
  - Totals are omitted, estimated or cached on large collections, or needed only by admin reports
  - Maintained counter or cached estimate for totals
  - Admin report that requires an exact total
  - Response with has-more and no total
Exceptions:
  - Admin reports that require exact totals.
Full procedure and acceptance criteria: `qualityguard rules explain API-PAG-005`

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

## API-ERR-002 Correct HTTP status code semantics
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Wrong status codes break caching, retries and client logic.
Checks:
  - Check 400 versus 422 for validation, 401 versus 403, 404 versus 409 and 5xx only for server faults.
Mode: ai-assisted. Look in: Status assignments: res.status(, status_code=, HttpStatus., ResponseEntity.status, return Response(status=, c.JSON(http.Status, StatusCode fields in error mappers | Error mapping code: catch blocks and exception filters that map domain errors to HTTP codes (NotFound, Unauthorized, Conflict, Validation)
FAIL when:
  - Unauthenticated request returns 403 instead of 401
  - Validation failure returns 500
  - Duplicate create returns 400 instead of 409
  - Unknown resource returns 200 with null body
PASS/ACCEPT when:
  - Each error class maps to a single documented status code
  - 5xx occurs only for unexpected server faults
  - 422 for semantic validation and 400 for malformed syntax, used consistently
  - Documented compatibility mapping kept for existing clients
  - 404 instead of 403 for resources deliberately hidden from callers
Exceptions:
  - Documented compatibility behavior for existing clients.
Full procedure and acceptance criteria: `qualityguard rules explain API-ERR-002`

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

## API-ERR-004 Field-level validation error detail
low | recommendation | fix risk low | autofix none | requires: httpServer
Intent: Clients need to know which field failed and why to correct input.
Checks:
  - Check validation errors list field paths and reasons without echoing sensitive values.
Mode: ai-assisted. Look in: Validation error builders: zod error issues mapping, pydantic ValidationError handling, class-validator constraints in exception filters, Joi details, Bean Validation ConstraintViolation mapping, FluentValidation error dictionaries | Error responses containing field, path, loc or errors arrays
FAIL when:
  - 400 response with only a top-level message and no field information
  - Validation response echoes a password or token value
  - Only the first invalid field is reported
PASS/ACCEPT when:
  - Every invalid field is listed with path and reason
  - Sensitive values are never echoed
  - Field path and code per error with no value echo
  - Generic error on authentication endpoints where detail would aid account enumeration
Exceptions:
  - Authentication endpoints where detail would aid enumeration.
Full procedure and acceptance criteria: `qualityguard rules explain API-ERR-004`

## API-ERR-005 429 responses carry Retry-After
low | recommendation | fix risk low | autofix none | requires: httpServer
Intent: Without guidance clients retry immediately and worsen overload.
Checks:
  - Check throttled responses include Retry-After or documented rate-limit headers.
Mode: ai-assisted. Look in: Rate limiters: express-rate-limit, rate-limiter-flexible, slowapi, django-ratelimit, Bucket4j, rack-attack, Upstash ratelimit, token bucket or sliding window code, 429 status literals | Header settings: Retry-After, RateLimit-Limit, RateLimit-Remaining, X-RateLimit-Reset, standardHeaders, legacyHeaders options
FAIL when:
  - 429 response with no Retry-After and no RateLimit headers
  - Limiter rejects requests with a bare 429 and empty body
PASS/ACCEPT when:
  - 429 responses include Retry-After or documented rate-limit headers
  - Gateway or proxy config in the repo that adds Retry-After
  - Limiter library defaults that set standardHeaders with the reset value
  - Internal API with fixed client retry behavior
Exceptions:
  - Internal APIs with fixed client behavior.
Full procedure and acceptance criteria: `qualityguard rules explain API-ERR-005`

## API-CAC-001 HTTP caching headers on cacheable responses
low | recommendation | fix risk low | autofix none | requires: httpServer
Intent: ETag and Cache-Control reduce load and support conditional requests.
Checks:
  - Check cacheable GET responses set validators and appropriate Cache-Control, and private data is not publicly cacheable.
Mode: ai-assisted. Look in: Response header setters: Cache-Control, ETag, Last-Modified, Vary, res.set, response.headers, setHeader, SetHeader, ResponseEntity headers, Response(headers=) | Conditional request handling: If-None-Match, If-Modified-Since, 304 Not Modified, ETag middleware
FAIL when:
  - Public reference data GET response with no ETag, Last-Modified or Cache-Control
  - Per-user JSON returned with public, max-age caching
  - Conditional request headers ignored and full body returned every time
PASS/ACCEPT when:
  - Cacheable GETs set ETag or Last-Modified and Cache-Control
  - Personalised responses set private or no-store
  - Framework ETag middleware that sets validators and handles 304
  - CDN or reverse proxy config in the repo that sets Cache-Control for the route
  - Real-time or fully dynamic endpoints with no-store
Exceptions:
  - Fully dynamic real-time endpoints.
Full procedure and acceptance criteria: `qualityguard rules explain API-CAC-001`

## API-VAL-001 Validate requests against the declared schema
high | conditional | fix risk low | autofix none | requires: httpServer
Intent: Requests that deviate from the published schema should be rejected consistently.
Checks:
  - Verify routes validate payloads against the OpenAPI or typed schema used for documentation.
Mode: ai-assisted. Look in: OpenAPI or typed schema usage: openapi.yaml, express-openapi-validator, FastAPI pydantic request models, NestJS ValidationPipe, springdoc with @Valid, oapi-codegen middleware, Zod schemas on routes | Validation calls in handlers: schema.parse(, validate(, Validator.validate, ajv.compile, @Valid, model_validate
FAIL when:
  - Route documented with a required field that the handler never validates
  - Handler accepts a body with a wrong type (string for integer) and passes it to business logic
  - Violations return 500 or are silently coerced
PASS/ACCEPT when:
  - Each route validates against the documented schema and returns 4xx naming the offending field
  - Framework validation generated from the OpenAPI schema
  - Typed request models that validate at the framework level
  - Webhook receiver with documented tolerance for extra fields, where signature is verified (see API-WHK-001)
  - Server ignores unknown extra fields where the contract allows additional properties (see API-CTR-003)
Exceptions:
  - Webhook receivers that must tolerate vendor payload drift.
Full procedure and acceptance criteria: `qualityguard rules explain API-VAL-001`

## API-VAL-002 Content-Type enforcement
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Parsing a body under the wrong content type causes ambiguity and parser-confusion bugs.
Checks:
  - Check handlers return 415 when the Content-Type is unsupported and 406 when Accept cannot be satisfied.
Mode: ai-assisted. Look in: Content-Type checks: req.is('application/json'), request.headers['content-type'], @Consumes, consumes:, Content-Type middleware, express.json({ type }), body parser content negotiation | Accept handling: produces, @Produces, Accept header checks, 406 responses, content negotiation helpers
FAIL when:
  - JSON parser applied to a text/plain body or a body with no Content-Type
  - Unsupported Content-Type falls through and the body is parsed as JSON anyway
PASS/ACCEPT when:
  - Unsupported Content-Type returns 415 and only declared media types are parsed
  - Framework rejects unsupported types before routing
  - Generic upload sink that sniffs content by design
Exceptions:
  - Endpoints that deliberately sniff content such as generic upload sinks.
Full procedure and acceptance criteria: `qualityguard rules explain API-VAL-002`

## API-VAL-003 Closed enumerations and bounds on inputs
medium | conditional | fix risk low | autofix none | requires: httpServer
Intent: Free-form strings or unbounded numbers where a closed set is expected invite invalid state.
Checks:
  - Check enum, length, range and format constraints exist on request schemas.
Mode: ai-assisted. Look in: Request schema constraints: enum, z.enum, Literal, @IsIn, @Max, @Min, @MaxLength, maxLength, min_length, Field(max_length=, Range, @Size, Length validators | Unbounded input: string fields without length, numeric fields without range, arrays without maxItems, free-form status or type fields
FAIL when:
  - status field accepted as any string and stored
  - Array input with no maximum length
  - Numeric quantity with no range check, allowing negative or huge values
PASS/ACCEPT when:
  - Enums, lengths and ranges exist for constrained fields and violations return 4xx
  - Database enum or check constraint mapped to a 4xx error
  - Intentionally open text fields such as notes with a documented max length
Exceptions:
  - Intentionally open text fields such as notes.
Full procedure and acceptance criteria: `qualityguard rules explain API-VAL-003`
