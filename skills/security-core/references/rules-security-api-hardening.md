# security-api-hardening: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-API-001 Rate limiting on authentication and costly endpoints
high | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Missing throttling enables brute force, scraping, and cost abuse.
Checks:
  - Check limits on login, OTP, password reset, and expensive operations
  - Verify limits keyed per account and IP
Mode: runtime. Look in: Route and middleware files: login, otp, password reset, token, search, export, AI or payment endpoints | Rate limit libraries and config: express-rate-limit, rack-attack, django-ratelimit, slowapi, @nestjs/throttler, Bucket4j, Redis INCR/EXPIRE counters | Gateway or WAF config: nginx limit_req, API gateway, Cloudflare rate limiting rules
FAIL when:
  - Login or OTP route has no limiter middleware and no gateway limit is documented
  - Limiter keyed only by IP for account-targeted endpoints
  - Burst of requests beyond the limit still returns 200 instead of 429
PASS/ACCEPT when:
  - Sensitive routes carry a stricter limiter than general routes
  - Exceeding the limit returns 429 with a Retry-After header
  - Global limiter applied to the whole router that covers the endpoint
  - Limits enforced by an edge gateway or WAF with documented config in the repo
Runtime check: Send more requests than the configured limit to login and OTP endpoints from one IP and one account; expect 429 with Retry-After.
Exceptions:
  - Internal-only APIs behind a gateway that limits
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-001`

## SEC-API-002 Request size and pagination bounded
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Unlimited payloads and page sizes cause resource exhaustion.
Checks:
  - Check body size limits and maximum page size enforcement
  - Review batch endpoints
Mode: ai-assisted. Look in: Body parser configuration: express.json limit, bodyParser, Rails config.api_only and max body, Django DATA_UPLOAD_MAX_MEMORY_SIZE, FastAPI/Starlette request limits, Spring spring.servlet.multipart.max-file-size | Pagination params: limit, per_page, page_size, pageSize, take in list handlers | Batch endpoints: bulk, batch, import, array bodies
FAIL when:
  - No body parser limit set and no proxy limit documented
  - limit query parameter used directly in a query with no maximum
  - Bulk endpoint iterates over an unbounded client array
PASS/ACCEPT when:
  - Explicit body size limit in parser or proxy config
  - Page size is min(requested, MAX) in list handlers
  - Batch endpoints reject arrays above a constant cap
  - Proxy-level body limit documented in the repo (nginx client_max_body_size)
  - Streaming upload endpoints that enforce their own byte limit
Exceptions:
  - Streaming uploads with their own limits
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-002`

## SEC-API-003 GraphQL introspection and depth controlled
medium | conditional | fix risk moderate | autofix none | requires: graphql
Intent: GraphQL permits expensive nested queries and schema discovery.
Checks:
  - Check depth, complexity, and alias limits
  - Review introspection exposure in production
Mode: ai-assisted. Look in: GraphQL server setup: Apollo Server, graphql-yoga, graphene, Strawberry, gqlgen, graphql-java, Hot Chocolate | Validation rules: depthLimit, graphql-depth-limit, graphql-query-complexity, costAnalysis, maxAliases | Introspection flags: introspection, NoSchemaIntrospectionCustomRule, environment checks on NODE_ENV or DEBUG
FAIL when:
  - No depth, complexity or alias limit anywhere in the server setup
  - Introspection on in production config with no authorization gate
PASS/ACCEPT when:
  - Depth or cost limit is applied in the validation rules array
  - Introspection disabled when NODE_ENV is production or behind an admin role
  - Persisted queries or an allowlist of operation hashes enforced at the server
  - Introspection enabled deliberately for a documented public schema
Exceptions:
  - Public APIs designed for open schema discovery
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-003`

## SEC-API-004 Error responses do not leak internals
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Stack traces and SQL errors help attackers map the system.
Checks:
  - Trigger errors and inspect responses for stack traces, queries, and paths
  - Check debug mode in production
Mode: runtime. Look in: Global error handlers: Express app.use((err, req, res, next)), FastAPI exception_handler, Django DEBUG setting, Rails config.consider_all_requests_local, Spring @ControllerAdvice, ASP.NET UseExceptionHandler | Debug flags and env config: DEBUG=True, debug: true, showStack, development-only error pages | Response serializers that include error.stack, message from DB drivers, or file paths
FAIL when:
  - Production config sets DEBUG or showStack to true
  - Response body contains a stack trace, SQL text, or absolute file path
  - Unhandled exception returns framework default HTML error page with traceback
PASS/ACCEPT when:
  - Generic error body with a correlation ID
  - Debug flag resolves to false in production config
  - Stack traces returned only when NODE_ENV or equivalent is development
  - Errors returned as RFC 7807 problem details without internals
Runtime check: Send malformed JSON and an invalid ID to a read endpoint on a production-like build; confirm the body has no stack, SQL, or path and includes a request ID.
Exceptions:
  - Development environments
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-004`

## SEC-API-005 API inventory and deprecated versions managed
low | recommendation | fix risk low | autofix none | requires: httpServer
Intent: Forgotten old versions and debug endpoints are common breach paths.
Checks:
  - Compare routes in code to documented inventory
  - Look for exposed debug and test endpoints
Mode: ai-assisted. Look in: Route registration: app.get/post, router.use with version prefixes, @Get/@Controller, urls.py, routes.rb, OpenAPI or Swagger spec files (openapi.yaml, swagger.json) | Debug and test routes: /debug, /test, /internal, /admin/dev, /__dev, actuator endpoints, pprof, graphiql paths | API docs or changelog files that list versions and deprecations
FAIL when:
  - Public route exists in code but not in the spec or docs
  - Debug or test endpoint reachable in production config
  - Old API version still mounted with no deprecation note
PASS/ACCEPT when:
  - Route list matches the spec, verified by a CI check or generator
  - Debug routes are guarded by environment checks
  - OpenAPI spec generated from code and verified in CI
  - Internal routes mounted only on a private listener
Exceptions:
  - Small services with a single reviewed router
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-005`

## SEC-API-006 Unsafe consumption of third-party API responses
medium | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Data from partner APIs should be validated like user input.
Checks:
  - Check schema validation of upstream responses before use in queries or rendering
  - Verify TLS and redirect handling
Mode: ai-assisted. Look in: HTTP clients calling third-party hosts: axios, fetch, requests, httpx, OkHttp, Retrofit, URLSession, Guzzle, HttpClient | Response parsing into models: json decode without schema, as any casts, Codable/Moshi/Gson with no validation | Upstream values used in SQL, HTML rendering, redirects, or file paths
FAIL when:
  - Upstream JSON used directly in a query or as HTML without validation
  - verify=False, rejectUnauthorized false, or trust-all certificate handling for a third-party host
  - Unbounded response size read into memory
PASS/ACCEPT when:
  - Responses parsed through a schema with length and type bounds
  - Errors from the upstream produce a safe fallback
  - Typed SDK from the provider that parses responses strictly
  - Responses only stored as opaque blobs never rendered or queried
Exceptions:
  - First-party internal services
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-006`

## SEC-API-007 HTTP method and content-type enforcement
low | recommendation | fix risk low | autofix none | requires: httpServer
Intent: Accepting unexpected methods or content types bypasses controls.
Checks:
  - Check handlers reject unsupported methods and media types
  - Test method override headers
Mode: runtime. Look in: Route definitions with explicit methods: methods=[...], @app.route, router.get, @RequestMapping, Rails resources | Method override middleware: methodOverride, X-HTTP-Method-Override, _method param, Rack::MethodOverride | Content negotiation or body parsers: express.json type, consumes attributes, Content-Type checks
FAIL when:
  - Method override middleware enabled on a state-changing API
  - Write endpoint accepts text/plain or form bodies that bypass JSON validation
  - Unsupported method returns 200
PASS/ACCEPT when:
  - Unsupported method returns 405 with Allow header
  - Unsupported Content-Type returns 415
  - Framework routing that returns 405 by default for unmatched methods
  - Gateway enforcing methods and content types before the app
Runtime check: Send PUT/DELETE with X-HTTP-Method-Override and a text/plain body to a JSON write endpoint; expect 405 or 415.
Exceptions:
  - Frameworks enforcing by routing
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-007`

## SEC-API-008 Idempotency and replay protection for sensitive operations
low | recommendation | fix risk moderate | autofix none | requires: httpServer
Intent: Duplicate or replayed requests can cause double charges or repeated actions.
Checks:
  - Check idempotency keys or nonce on payment-like operations
  - Review retry behaviour
Mode: ai-assisted. Look in: Payment, order, transfer, or create endpoints: /payments, /charges, /orders, /transfers, /withdrawals, /credits | Idempotency handling: Idempotency-Key header, idempotency_key column, unique constraints on request IDs, Stripe-style key storage | Retry logic in clients and webhooks that re-send the same action
FAIL when:
  - Payment or order create has no key and no unique constraint on a client reference
  - Stored key returns a new result on replay instead of the original response
PASS/ACCEPT when:
  - Idempotency key stored with the response and returned on replay
  - Unique index enforces one operation per key
  - Provider-side idempotency keys passed on every call
  - Naturally idempotent operations such as PUT to a fixed resource
Exceptions:
  - Naturally idempotent operations
Full procedure and acceptance criteria: `qualityguard rules explain SEC-API-008`

## SEC-SSR-001 Server fetches of user-supplied URLs are restricted
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: SSRF lets attackers reach internal services and cloud metadata.
Checks:
  - Trace URL inputs into server HTTP clients
  - Check allowlists of schemes, hosts, and ports
Mode: ai-assisted. Look in: Server HTTP clients: requests.get, httpx, urllib, axios, node-fetch, fetch, Net::HTTP, HttpClient, OkHttp, Guzzle, curl bindings | URL parameters from requests: url, callback, image, avatar, webhook, feed, import, fetch_url, target | Shared fetch wrappers or SSRF guard helpers such as safeFetch, ssrf, allowlist utilities
FAIL when:
  - requests.get(url) with url from request body and no allowlist
  - Redirects followed to any host after the initial check
  - Scheme not restricted, so file:// or gopher:// reach the client
PASS/ACCEPT when:
  - URL parsed and host compared against an allowlist
  - Redirects disabled or re-validated on each hop
  - Fetch to a fixed internal or vendor host with user data only in the path or query
  - Shared safe-fetch wrapper with host and scheme allowlist applied to all callers
Exceptions:
  - Fetching only fixed vendor hosts
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SSR-001`

## SEC-SSR-002 Private and metadata IP ranges blocked after DNS resolution
high | conditional | fix risk moderate | autofix none | requires: httpClient
Intent: Hostname checks alone are bypassed by DNS rebinding and alternate IP encodings.
Checks:
  - Verify resolved addresses exclude loopback, link-local, private ranges, and metadata IPs
  - Check that the validated IP is the one connected to
Mode: ai-assisted. Look in: Outbound fetch helpers and their DNS resolution: dns.lookup, socket.getaddrinfo, InetAddress.getByName, net.LookupIP, custom http.Agent or lookup option | IP range checks: 127.0.0.0/8, 10.0.0.0/8, 169.254.169.254, ::1, fc00::/7, fe80::/10, private range helpers such as ipaddr.js, ipaddress, netaddr | Infra config for metadata access: IMDSv2 settings in Terraform (http_tokens = required), launch templates, GCP metadata flavor headers
FAIL when:
  - Hostname allowlist checked, but the request resolves the host again at connect time
  - No check for 169.254.169.254 or private ranges on user-driven fetches
  - Cloud instances with IMDSv1 enabled and SSRF-reachable fetchers
PASS/ACCEPT when:
  - Resolved IP validated and used for the connection
  - Metadata and private ranges blocked after resolution
  - Egress proxy that filters destinations and is the only route for outbound fetches
  - Connection pinned to a validated IP via a custom lookup hook
Human evidence needed: Cloud console or Terraform state showing the instance metadata option (IMDSv2 required) for hosts that run fetchers, plus egress proxy configuration if used.
Exceptions:
  - Egress-restricted networks with documented controls
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SSR-002`

## SEC-SSR-003 Webhook and callback URLs registered by users are validated
medium | conditional | fix risk moderate | autofix none | requires: httpClient | confirm: Product allows customer-defined callback URLs
Intent: Customer-defined callbacks are SSRF vectors if unrestricted.
Checks:
  - Check URL validation on registration and on each delivery
  - Verify HTTPS-only and blocked internal ranges
Mode: ai-assisted. Look in: Webhook or callback URL fields in settings, subscription, or integration models: callback_url, webhook_url, endpoint, notify_url | Registration and update handlers for those fields and their validators | Delivery workers that POST to stored callback URLs
FAIL when:
  - Callback URL accepted without scheme or host check
  - Validation only at registration with no check at delivery time
  - Response body of the callback returned to the customer API
PASS/ACCEPT when:
  - HTTPS-only and internal ranges blocked at registration and delivery
  - Delivery responses discarded or summarized
  - Delivery through an egress proxy that filters internal destinations
  - Callback URLs restricted to a verified domain the customer proves ownership of
Exceptions:
  - Callbacks limited to pre-approved partners
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SSR-003`

## SEC-SSR-004 Image and link preview fetchers are isolated
medium | recommendation | fix risk moderate | autofix none | requires: httpClient
Intent: Preview and thumbnail services fetch arbitrary URLs and parse hostile content.
Checks:
  - Check that fetchers run with limited network access and size and time limits
  - Verify content-type and decoder safety
Mode: ai-assisted. Look in: Link preview or unfurl code: open graph fetchers, og:image parsing, cheerio or jsdom on fetched HTML, metascraper, LinkPreview | Image processing on fetched content: sharp, ImageMagick, Pillow, libvips, ffmpeg, thumbnailer services | Timeout, max size, and redirect settings in the fetch call
FAIL when:
  - Preview fetch with no timeout or size cap
  - Image decoder runs in the main request process on fetched bytes with no content-type check
PASS/ACCEPT when:
  - Timeout, size cap, and redirect limit on every preview fetch
  - Parsing runs in an isolated worker
  - Managed third-party preview API with no internal network access
  - Fetcher deployed in an isolated network segment with egress restrictions
Exceptions:
  - Previews from trusted sources only
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SSR-004`

## SEC-SSR-005 Outbound HTTP clients enforce timeouts and redirect limits
low | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Unbounded outbound calls exhaust resources and extend SSRF abuse.
Checks:
  - Check timeout configuration and redirect following limits
  - Look for infinite default timeouts
Mode: ai-assisted. Look in: Outbound client construction: axios.create, got, requests.Session, httpx.Client, HttpClient with timeouts, OkHttp builder, URLSession configuration, Guzzle options | Timeout keywords: timeout, connectTimeout, readTimeout, socket_timeout, Timeout.Infinite, redirect, max_redirects, allowRedirects | Per-call HTTP usage without explicit options: fetch(url) with no signal, requests.get(url) with no timeout
FAIL when:
  - requests.get(url) with no timeout argument on server code
  - HTTP client built with infinite read timeout
  - Redirects followed without limit
PASS/ACCEPT when:
  - Explicit connect and read timeouts on every server-side client
  - Redirect limit set or redirects disabled
  - Shared client with timeouts configured once and used by all callers
  - Library whose default timeout is bounded in the pinned version, verified in its docs
Exceptions:
  - Streaming downloads with explicit limits
Full procedure and acceptance criteria: `qualityguard rules explain SEC-SSR-005`
