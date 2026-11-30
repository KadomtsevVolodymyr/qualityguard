# Node.js (Express, Fastify) guidance for QualityGuard

Verify all identifiers and defaults against current Express and Fastify docs before reporting. Where a version matters, it is noted inline.

## Where the code lives
- Entry point: `package.json` `main` / `scripts.start`; typically `src/server.js`, `src/app.js`, `server.ts`, `index.ts`.
- Express app: `express()` call; routes via `app.get/post/use` or `Router()` modules (`routes/`, `src/routes/`).
- Fastify app: `Fastify(` / `fastify(` call; routes via `fastify.route`, `fastify.get`, or plugins registered with `fastify.register(...)`.
- Config and env: `process.env`, `.env*`, `config/`, `src/config.*`.
- Migrations and DB clients: `knex`, `prisma/`, `drizzle/`, `migrations/`, `pg`, `mysql2`.
- Tests: `test/`, `__tests__/`, `*.test.js`, `*.spec.ts`.

## Request validation
- Express has no built-in body schema validation. Validators seen in practice: `zod` (`schema.parse` / `safeParse` in middleware), `express-validator` (`body()`, `validationResult`), `joi`, `ajv`.
- Fastify validates with JSON Schema declared per route: `schema: { body, querystring, params, headers, response }`. Validation is active only when the schema is declared on the route or plugin; a route without `schema` is unvalidated, so search for routes missing it.
- Fastify `response` schemas also act as serialization filters (fields not in the schema are dropped). This is a valid protection against over-exposure, not a missing control.
- Body size limits: `express.json({ limit })` (default 100kb); Fastify `bodyLimit` (default 1 MiB). Absence of an explicit limit is a finding only when the default is unsuitable for the route.
- Do not report unvalidated input when the value goes only to a typed ORM parameter bound through the driver; report it when it reaches SQL text, shell, file paths, URLs or redirects.

## Auth middleware
- Express: `passport` strategies, `express-jwt` (v8 uses `jose`), `jsonwebtoken`, custom `(req, res, next)` middleware. Check that auth middleware is mounted before the routes it protects, and that router-level `use` does not leave some routes outside it.
- Fastify: `@fastify/jwt` (`fastify.authenticate` decorator used in `onRequest` or `preHandler`), `@fastify/auth`, `@fastify/session`. A hook registered inside a child plugin only applies to that plugin's routes (encapsulation).
- JWT verification: `jwt.verify(token, key, { algorithms: [...] })` must pin `algorithms`. `jwt.decode` without `verify` is not authentication.
- Password hashing: `bcrypt`, `bcryptjs`, `argon2`, `scrypt` via `crypto.scrypt`. Plain SHA-256 or MD5 for passwords is a finding.
- Constant-time comparison for secrets or tokens: `crypto.timingSafeEqual` (lengths must match first).
- Valid equivalents that must not be reported as missing auth: a gateway or reverse proxy enforcing auth upstream when the app is only reachable through it (verify network config); `passport` with `session: false`.

## Error handling
- Express error middleware is identified by four parameters `(err, req, res, next)` and must be registered after routes. A missing final handler lets Express default HTML stack traces out when `NODE_ENV` is not `production`.
- Express 5 async handlers: rejected promises reach error middleware automatically; do not report missing try/catch on async handlers under Express 5 unless the handler performs work outside the promise chain (for example in callbacks).
- Fastify: `setErrorHandler(fn)` / `fastify.setErrorHandler`, `reply.code(...).send(...)`; Fastify's default handler does not expose stack traces in production. Check `error.statusCode` handling for 4xx vs 5xx.
- Unhandled rejections and exceptions: `process.on('unhandledRejection')` / `'uncaughtException'`. Node 15+ crashes on unhandled rejection by default; logging-and-continuing after `uncaughtException` is a finding.
- Do not report a route for lacking a try/catch when a centralized error handler is registered and the error type is handled there.

## Rate limiting
- Express: `express-rate-limit` (`rateLimit({ windowMs, limit })`), `rate-limiter-flexible`. Mount on auth and expensive routes, not only globally.
- Fastify: `@fastify/rate-limit` registered at root or per route `config.rateLimit`.
- Behind a proxy, the client IP needs `app.set('trust proxy', ...)` (Express) or `trustProxy` (Fastify). Wrong trust-proxy settings make per-IP limits ineffective; set the value to the actual hop count or the proxy's IP list, not `true` on a directly exposed server.
- Valid alternative: rate limiting done at the gateway, CDN or WAF, if the app's own limits are documented as secondary.

## Security headers and CORS
- Express: `helmet()` via `app.use(helmet())` before routes; `cors()` with explicit `origin`. `cors({ origin: true, credentials: true })` reflects any origin and is a finding.
- Fastify: `@fastify/helmet`, `@fastify/cors`.
- Cookies: `res.cookie(name, value, { httpOnly, secure, sameSite })`; Fastify `@fastify/cookie` with `reply.setCookie`.
- Do not report helmet as missing when the app serves only JSON APIs and the gateway sets headers; verify before reporting.

## Secrets and config
- Read secrets from `process.env` or a secret manager client; never commit `.env` with real values. Validate env at startup (`zod` schema over `process.env`, `envalid`, `@fastify/env`).
- Check for hardcoded keys in source (`apiKey =`, `secret:`), in `docker-compose` and CI files.

## Database access, pooling, transactions
- `pg`: `new Pool({ max, idleTimeoutMillis, connectionTimeoutMillis })`. Pool size times instance count must stay under server connection limits. `pool.query(text, params)` with `$1` placeholders is the parameterized form.
- `mysql2`: `createPool({ connectionLimit, ... })`; placeholders `?` with `execute` or `query(sql, values)`.
- Transactions: `pg` uses `BEGIN`/`COMMIT`/`ROLLBACK` on one checked-out client (`pool.connect()`), with `client.release()` in `finally`. Using `pool.query('BEGIN')` on pool-level queries is a bug because statements can run on different connections.
- ORM equivalents: `prisma.$transaction(async (tx) => ...)`, `knex.transaction(async (trx) => ...)`, Drizzle `db.transaction`.
- SQL injection: flag string concatenation or template literals inserted into SQL text. Tagged templates from `pg`-compatible libraries that build parameters (for example `sql` tag in `postgres`/`slonik`) are safe.
- Migrations: `knex migrate`, `prisma migrate`, `node-pg-migrate`, `typeorm migration:run`. Check that migrations are run as a deploy step, not at each app start by every replica.

## Logging and observability
- Logging: `pino` (with `pino-http`), `winston`, `bunyan`. `console.log` in request paths is a finding in production services.
- Redact secrets: pino `redact: [...]` option, `req.headers.authorization`, `cookie`.
- Request IDs: `pino-http` `genReqId`, Fastify `requestIdHeader` / `genReqId`.
- Health checks: custom `GET /healthz` or `/health` routes; `@fastify/under-pressure` provides `healthCheck`. Liveness must not depend on the database; readiness may.
- Metrics: `prom-client`, `@fastify/metrics`.

## Timeouts, shutdown, outbound calls
- Server timeouts: Node `server.requestTimeout`, `server.headersTimeout`, `server.keepAliveTimeout`; Fastify `requestTimeout`, `connectionTimeout`, `keepAliveTimeout`.
- Outbound HTTP: `fetch(url, { signal: AbortSignal.timeout(ms) })`, `axios` with `timeout`, `got` with `timeout`. Missing timeouts on outbound calls are a finding.
- Graceful shutdown: handle `SIGTERM`, call `server.close()` (Express) or `fastify.close()`, close DB pools, then exit. Fastify also has `forceCloseConnections`.

## Webhooks and job queues
- Webhook signature verification must use the raw body. Express: `express.raw({ type: 'application/json' })` on the route before JSON parsing. Fastify: `addContentTypeParser` with `parseAs: 'buffer'` or `fastify-raw-body`. Parsing JSON first and then verifying a re-serialized body is a finding.
- Compare signatures with `crypto.timingSafeEqual`; enforce timestamp tolerance for replay protection.
- Queues: `bullmq`, `bull`, `pg-boss`, `agenda`. Check retry policy, idempotency keys and dead-letter handling.

## Dangerous APIs to search
- `eval(`, `new Function(`, `vm.runInNewContext` with user input.
- `child_process.exec(` with interpolated strings (use `execFile`/`spawn` with argument arrays).
- `res.redirect(` / `res.location(` with unvalidated user input (open redirect).
- `path.join(base, userInput)` followed by file reads (path traversal); `express.static` with user-controlled roots.
- `JSON.parse` on unbounded input without body limits.
- `new RegExp(userInput)` (ReDoS).
- `Math.random()` used for tokens, IDs or reset codes; use `crypto.randomBytes` or `crypto.randomUUID`.

## Common false positives
- `express.static` serving a build directory with a fixed path is not traversal.
- `app.use(express.json())` placed on a router that is mounted after auth is a valid order.
- Test files and fixtures using fake secrets, `NODE_ENV=test` branches.
- Fastify `response` schema filtering is a protection, not dead code.
- Express 5 async handlers without try/catch (see error handling).

## Verify against current docs
- Exact Express 5 path syntax and `req.query` parser defaults.
- Fastify v5 defaults for `bodyLimit`, `requestTimeout`, and logger redaction options.
- Node.js LTS support dates.
