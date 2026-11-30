# Spring Boot guidance for QualityGuard

Verify identifiers and defaults against current Spring Boot and Spring Security docs before reporting.

## Where the code lives
- Entry: `@SpringBootApplication` class; controllers `@RestController` in `controller/`, `web/`, `api/`.
- Services `@Service`, repositories `@Repository` or Spring Data interfaces extending `JpaRepository`.
- Config: `src/main/resources/application*.yml|properties`, `@ConfigurationProperties` classes.
- Security: `SecurityFilterChain` beans in `config/` or `security/`.
- Migrations: `src/main/resources/db/migration` (Flyway) or `db/changelog` (Liquibase).

## Request validation
- Bean Validation: `@Valid` or `@Validated` on `@RequestBody`, `@NotNull`, `@NotBlank`, `@Size(max=...)`, `@Email`, `@Pattern`. Annotations without `@Valid` at the parameter are not enforced.
- Path and query params need `@Validated` on the controller class for constraint annotations.
- DTOs as Java records with constraint annotations are valid.
- Entities exposed directly as request bodies allow mass assignment; check for DTO separation.

## Auth
- Spring Security 6: define `SecurityFilterChain` beans; `http.authorizeHttpRequests(auth -> auth.requestMatchers(...).authenticated().anyRequest().denyAll())`. Ending with `anyRequest().permitAll()` is a finding unless intended.
- Method security: `@EnableMethodSecurity` plus `@PreAuthorize`. Annotations do nothing without the enable annotation.
- Resource server JWT: `http.oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))`; `JwtDecoder` validates signature and issuer. Custom decoders must validate `aud` and `exp`.
- CSRF: keep enabled for cookie or session auth; `csrf(c -> c.disable())` is valid for stateless bearer-token APIs only.
- Password storage: `PasswordEncoder` bean using `DelegatingPasswordEncoder` or `Argon2PasswordEncoder`/`BCryptPasswordEncoder`. `NoOpPasswordEncoder` is a finding.
- Constant-time comparison: `MessageDigest.isEqual`.
- Ownership: check the principal against the loaded entity, not only the role.

## Error handling
- `@RestControllerAdvice` with `@ExceptionHandler`; `ResponseEntityExceptionHandler` covers Spring MVC exceptions.
- Use `ProblemDetail` (RFC 9457) for error bodies; do not include exception messages or stack traces for 5xx.
- `server.error.include-stacktrace=never` and `include-message=never` are the defaults; setting them to `always` in production is a finding.

## Rate limiting
- Bucket4j (`bucket4j-core`, `bucket4j-redis`) or Resilience4j `RateLimiter` (`@RateLimiter(name=...)`). In-memory buckets are per instance.
- Behind a proxy set `server.forward-headers-strategy=framework` (or `native`) and trust only known proxies.
- Valid alternative: gateway rate limiting (Spring Cloud Gateway `RequestRateLimiter`).

## Database, transactions, pooling
- `@Transactional` on service methods. Self-invocation within the same bean bypasses the proxy, so the annotation is not applied.
- `@Transactional(readOnly = true)` for queries; `@Transactional` on private methods is ignored.
- Hikari pool: `spring.datasource.hikari.maximum-pool-size`, `connection-timeout`, `max-lifetime`. Pool size times instances must fit DB limits.
- `spring.jpa.hibernate.ddl-auto` must be `validate` or `none` in production; `create`, `create-drop` or `update` is a finding.
- SQL injection: JPQL with `:param` binding and `@Query` parameters are safe. String concatenation in `createQuery`, `createNativeQuery`, or `@Query(nativeQuery = true)` built from input is a finding.
- Migrations: Flyway (`spring.flyway.*`) or Liquibase run on startup; with many replicas check locking, or run as a deploy step.

## Secrets and config
- `${DB_PASSWORD}` placeholders resolved from environment; literal passwords in `application.yml` are findings.
- `@ConfigurationProperties` with `@Validated` fails fast on missing values.
- Spring Cloud Vault or AWS/GCP secret integrations are valid.
- Actuator endpoints with sensitive data: `management.endpoints.web.exposure.include` should list only needed endpoints; `include=*` is a finding.

## Health checks
- Actuator: `management.endpoint.health.probes.enabled=true` exposes liveness and readiness groups. Keep DB checks in readiness only.

## Logging
- SLF4J with Logback. Do not log request bodies or `Authorization` headers; mask fields in `toString()` of DTOs holding secrets.
- `System.out` in application code is a finding in services.

## Outbound calls and timeouts
- `RestClient` or `WebClient` with explicit timeouts (`ClientHttpRequestFactory` timeouts for `RestClient`; `responseTimeout` for `WebClient` via `HttpClient`). `RestTemplate` is in maintenance mode; not a finding by itself.

## Webhooks
- Read the raw body with `@RequestBody byte[]` or `String` before deserializing; verify HMAC with `MessageDigest.isEqual` on decoded bytes; enforce timestamp tolerance.
- Webhook endpoints excluded from CSRF must be explicitly scoped by path.

## Tenancy
- Hibernate `@TenantId` (6.4+) or `@Filter` with session-enabled filter; Spring Data repositories without tenant filter are a finding.
- Postgres RLS: set `set_config('app.tenant_id', ?, true)` inside the transaction. See postgresql adapter.

## Queues and async
- `@RabbitListener`, `@KafkaListener`, Spring Batch, `@Scheduled`. Check acknowledgement mode, retries and dead-letter queues; `@Scheduled` on every replica needs a lock (ShedLock).
- `@Async` without a bounded executor is a finding.

## CORS
- `CorsConfigurationSource` bean with explicit origins; `allowedOrigins("*")` with `allowCredentials(true)` is invalid and a finding.

## Common false positives
- `@Transactional` on a repository interface method (Spring Data repositories are transactional by default).
- `permitAll()` on `/actuator/health` and login endpoints.
- `csrf().disable()` in stateless bearer-token API configs.
- Test configs with `ddl-auto=create-drop` under `src/test`.

## Verify against current docs
- Spring Security 6 DSL names.
- Actuator exposure defaults in the Boot version in use.
- `@TenantId` availability in the managed Hibernate version.
