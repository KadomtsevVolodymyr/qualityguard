# NestJS guidance for QualityGuard

Verify identifiers and defaults against current NestJS docs before reporting.

## Where the code lives
- Bootstrap: `NestFactory.create(` in `src/main.ts`.
- Modules: `@Module(` in `src/**/*.module.ts`; controllers `@Controller(`; providers `@Injectable(`.
- Config: `ConfigModule.forRoot(` (`@nestjs/config`), `.env*`.
- DB: `TypeOrmModule`, `DataSource`, `PrismaService`, `migrations/`.
- Tests: `*.spec.ts`, `test/*.e2e-spec.ts`.

## Request validation
- Global validation: `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))` with `class-validator` and `class-transformer` DTOs. Missing `whitelist` lets extra properties through to services.
- Inline validation with `ParseIntPipe`, `ParseUUIDPipe` on params is valid.
- Zod alternative: a custom pipe calling `schema.parse`; `nestjs-zod` is a valid equivalent.
- A DTO class without decorators is not validation, even when `ValidationPipe` is present.

## Auth
- Guards implement `CanActivate`; apply with `@UseGuards(...)` or globally via `{ provide: APP_GUARD, useClass: AuthGuard }`.
- Passport: `@nestjs/passport` with `AuthGuard('jwt')`; JWT: `@nestjs/jwt` (`JwtService.verifyAsync`). Verify that algorithms are pinned in the strategy or verify options.
- Public routes: `@Public()` custom decorator with `Reflector` is a valid pattern when a global guard is used; check the guard honors it.
- Authorization: `RolesGuard` with `Reflector.get(ROLES_KEY, ...)`; ownership checks belong in services, not only guards.
- Do not report a controller as unauthenticated when a global `APP_GUARD` covers it.

## Error handling
- Throw `HttpException` subclasses (`NotFoundException`, `BadRequestException`); unknown errors become 500 with a generic body.
- Custom filters: `@Catch()` implementing `ExceptionFilter`, registered globally via `APP_FILTER` or `app.useGlobalFilters`. Ensure filters do not return `exception.stack`.
- Log in the filter, not only in controllers.

## Rate limiting
- `@nestjs/throttler`: `ThrottlerModule.forRoot([{ ttl, limit }])`, `ThrottlerGuard` via `APP_GUARD`, `@Throttle({ default: { ... } })` or `@SkipThrottle()`.
- Behind a proxy set `app.set('trust proxy', ...)` on the Express adapter, or the throttler will key on the proxy IP.
- Valid alternative: limits enforced at a gateway or WAF.

## Security headers and CORS
- `app.enableCors({ origin: [...] })` with explicit origins; `origin: true` with `credentials: true` is a finding.
- `helmet()` via `app.use(helmet())` (Express) or `@fastify/helmet` registration (Fastify adapter).

## Config and secrets
- `ConfigModule.forRoot({ validate })` or `validationSchema` (Joi) fails fast on missing env. Reading `process.env` directly in providers is a weaker pattern, not an automatic finding.
- Check for secrets in `*.module.ts` literals and `docker-compose` files.

## Database, transactions, pooling
- TypeORM: `DataSource.transaction(async (manager) => ...)` or `QueryRunner` with `startTransaction`, `commit`, `rollbackTransaction`, `release()` in `finally`. Using a repository outside the transaction manager inside a transaction is a bug.
- Prisma: `prisma.$transaction(async (tx) => ...)`; interactive transactions need `timeout` on long work.
- Pooling: TypeORM `extra: { max, idleTimeoutMillis }` for `pg`; Prisma `connection_limit` in the URL. Size against instance count and DB limits.
- Migrations: `typeorm migration:run` as deploy step; `prisma migrate deploy`. `synchronize: true` in production is a finding.
- Raw queries: `query('... $1', [v])` is safe; template string interpolation into SQL is a finding.

## Health checks
- `@nestjs/terminus`: `HealthModule`, `HealthCheckService.check`, indicators such as `TypeOrmHealthIndicator`. Expose liveness without DB dependency and readiness with it.

## Logging
- Built-in `Logger` from `@nestjs/common`; `app.useLogger(...)` for structured output. `nestjs-pino` is a valid structured logger.
- Redact `authorization` and `cookie` headers; do not log DTO bodies containing credentials.

## Tenancy
- Scope queries by tenant ID taken from the authenticated principal, not request body. Request-scoped providers (`Scope.REQUEST`) are a valid way to carry tenant context but cost performance; verify usage.
- Postgres RLS: set `SET LOCAL app.tenant_id` inside the transaction. See the postgresql adapter.

## Webhooks
- Enable `rawBody: true` at bootstrap and verify HMAC over `req.rawBody`. Verifying a re-serialized `@Body()` is a finding.
- Compare signatures with `crypto.timingSafeEqual`; check timestamp tolerance.

## Job queues
- `@nestjs/bullmq` (current) or `@nestjs/bull` (legacy). Check retries, `attempts`, `backoff`, idempotent processors, and failed-job handling.
- `@nestjs/schedule` `@Cron` jobs running on every replica need a lock or a single-runner setup.

## Lifecycle
- `app.enableShutdownHooks()` so `OnApplicationShutdown` hooks close DB pools and queues.

## Common false positives
- Global `ValidationPipe` configured in `main.ts` covers all controllers, even without per-route pipes.
- `@Public()` routes intentionally bypass auth.
- Test modules that override guards with `overrideGuard`.

## Verify against current docs
- ValidationPipe option names and defaults.
- Throttler v6 configuration shape (array of named throttlers).
- `rawBody` bootstrap option.
