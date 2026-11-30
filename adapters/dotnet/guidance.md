# ASP.NET Core (.NET) guidance for QualityGuard

Verify package names, middleware order and defaults against current Microsoft docs before reporting.

## Where the code lives
- Entry point: `Program.cs` (`WebApplication.CreateBuilder`, `builder.Services`, `app.Use*`, `app.Map*`).
- Controllers: `Controllers/`, `[ApiController]`, `[Route]`; minimal APIs: `app.MapGet`/`MapPost` in `Program.cs` or `Endpoints/`.
- Config: `appsettings*.json`, `appsettings.Development.json`, `IConfiguration`, user secrets, environment variables, Azure Key Vault provider.
- Data: `DbContext` classes, `Migrations/`, `*.Designer.cs`, Dapper `QueryAsync`.
- Tests: `*.Tests.csproj`, `WebApplicationFactory<T>`.

## Request validation
- Minimal APIs: validate explicitly (FluentValidation, `Validator.TryValidateObject`, or the built-in validation filter where the target framework provides it; verify the version). Flag handlers that bind a `[FromBody]` or record without validation when the input reaches queries or file paths.
- MVC controllers with `[ApiController]` return 400 automatically on invalid model state; `[ApiController]` is a valid validation control.
- Use `DataAnnotations` attributes (`[Required]`, `[StringLength]`, `[Range]`) on DTOs; avoid binding directly to EF entities (mass assignment).
- Set request size limits: Kestrel `Limits.MaxRequestBodySize`, `[RequestSizeLimit]`, and `[RequestFormLimits]` for forms.
- SQL: flag `FromSqlRaw` / `ExecuteSqlRaw` with string interpolation; `FromSqlInterpolated` and `ExecuteSqlInterpolated` are parameterized.

## Auth middleware
- Authentication: `AddAuthentication(...).AddJwtBearer(...)`, `AddCookie`, `AddOpenIdConnect`. Pipeline order: `app.UseAuthentication(); app.UseAuthorization();` between `UseRouting` and endpoint mapping. Wrong order is a finding.
- Authorization: `[Authorize]`, `RequireAuthorization()` on endpoints, policies via `AddAuthorizationBuilder` / `AddAuthorization`. Check for `[AllowAnonymous]` on sensitive endpoints.
- Resource-based checks: `IAuthorizationService.AuthorizeAsync(user, resource, policy)`; role checks alone for object-level access are a finding.
- JWT: set `ValidateIssuer`, `ValidateAudience`, `ValidateLifetime`, `ValidateIssuerSigningKey` (defaults are true in recent versions; verify when overridden). Setting them to false is a finding.
- ASP.NET Core Identity: password policy and lockout options in `AddIdentity`.

## Error handling
- Production: `app.UseExceptionHandler(...)` and `app.UseHsts()`; `UseDeveloperExceptionPage` must only run in Development.
- `IExceptionHandler` (.NET 8+) with `AddExceptionHandler<T>()` and `app.UseExceptionHandler()`; return `ProblemDetails` (`AddProblemDetails`).
- Do not expose exception messages or stack traces in responses.

## Rate limiting
- `builder.Services.AddRateLimiter(...)` with `FixedWindowLimiter`, `SlidingWindowLimiter`, `TokenBucketLimiter`, `ConcurrencyLimiter`; apply with `app.UseRateLimiter()` and `.RequireRateLimiting(policy)`.
- Partitioned limits by user or IP via `PartitionedRateLimiter.Create`. Behind proxies, configure `UseForwardedHeaders` with known proxies or the client IP is the proxy's.

## Security headers, CORS and HTTPS
- `app.UseHttpsRedirection()`, `app.UseHsts()` in non-development; `AddCors` with explicit origins. `AllowAnyOrigin()` combined with `AllowCredentials()` is invalid and must not appear.
- Anti-forgery: `AddAntiforgery` and `ValidateAntiForgeryToken` for cookie-authenticated form posts; not required for bearer-token APIs.

## Secrets and config
- Secrets from user secrets (dev), environment variables, Key Vault or other providers. Do not commit `appsettings.Production.json` with real connection strings.
- `ConnectionStrings` with passwords in committed `appsettings.json` is a finding.
- Data protection keys: `AddDataProtection().PersistKeysTo...` in multi-instance deployments.

## Database, transactions and pooling
- EF Core: `DbContext` registered scoped; `AddDbContextPool` for pooling. Transactions with `BeginTransactionAsync` or `SaveChangesAsync` (implicit single transaction). `ExecuteUpdateAsync` and `ExecuteDeleteAsync` are single statements.
- Concurrency: `[ConcurrencyCheck]` or `IsRowVersion()`; optimistic concurrency exceptions (`DbUpdateConcurrencyException`) must be handled.
- Migrations: `dotnet ef migrations`, `Database.Migrate()` at startup is a finding for multi-replica services; use deploy-time migration.
- Connection resiliency: `EnableRetryOnFailure()` on the Npgsql or SQL Server provider.
- Connection pool: `Max Pool Size` in connection string; match to replica count.

## Logging and observability
- `ILogger<T>` with structured messages `LogInformation("x {Id}", id)`; avoid string interpolation in log calls.
- Health checks: `builder.Services.AddHealthChecks()`, `app.MapHealthChecks("/health/live")` with `Predicate` tags for liveness vs readiness.
- Serilog or OpenTelemetry exporters; redact sensitive fields.

## Timeouts and outbound calls
- `HttpClient` via `IHttpClientFactory`; set `Timeout` or use `AddStandardResilienceHandler()` (Microsoft.Extensions.Http.Resilience). Using `new HttpClient()` per request is a finding (socket exhaustion).
- Cancellation tokens: pass `HttpContext.RequestAborted` into async data calls.

## Webhooks and background jobs
- Signature verification must read the raw body (`Request.EnableBuffering()` then read bytes) before model binding. Compare with `CryptographicOperations.FixedTimeEquals`.
- Background work: `BackgroundService`, `IHostedService`, Hangfire, Quartz.NET. Check idempotency and retry policy.

## Dangerous APIs to search
- `Process.Start` with interpolated arguments.
- `BinaryFormatter` (removed in .NET 9; flag any use) and unsafe `TypeNameHandling` in `Newtonsoft.Json`.
- `File.ReadAllText` / `Path.Combine` with user input (path traversal).
- `Redirect(` with user-controlled URL; use `LocalRedirect` for local paths.
- `Random` used for tokens; use `RandomNumberGenerator`.

## Common false positives
- `[AllowAnonymous]` on health and public metadata endpoints.
- `UseDeveloperExceptionPage` guarded by `IsDevelopment()`.
- Test projects using in-memory providers and fake keys.

## Verify against current docs
- Exact .NET version support dates and default JWT validation settings.
- Built-in validation support for minimal APIs in the target .NET version.
