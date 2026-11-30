# Laravel guidance for QualityGuard

Verify facade names, config keys and middleware aliases against current Laravel docs before reporting.

## Where the code lives
- Routes: `routes/web.php`, `routes/api.php`, `routes/console.php`; `Route::` calls and `Route::resource`.
- Middleware: `app/Http/Middleware/`, `bootstrap/app.php` (Laravel 11+ `->withMiddleware`), `app/Http/Kernel.php` (older versions).
- Requests and validation: `app/Http/Requests/` (FormRequest), inline `$request->validate(`, `Validator::make(`.
- Config: `config/*.php`, `.env` (not committed with secrets), `config/app.php` `debug`, `config/session.php`, `config/cors.php`, `config/sanctum.php`.
- Data: `database/migrations/`, `app/Models/`, Eloquent, `DB::transaction(`, `DB::table(`.
- Jobs and events: `app/Jobs/`, `app/Listeners/`, `config/queue.php`, Horizon `config/horizon.php`.
- Webhook routes: often under `routes/api.php` with `VerifyCsrfToken` exclusions in `bootstrap/app.php` (`validateCsrfTokens(except:)`).

## Request validation
- `FormRequest` with `rules()` and `authorize()`. `authorize()` returning `true` on sensitive actions is a finding.
- `$request->validated()` returns only validated keys; passing `$request->all()` into `Model::create` or `update` is mass assignment risk. Check `$fillable` or `$guarded` on models.
- Eloquent: `$casts`, `$hidden`; use `only()` or DTOs for writes.
- Raw SQL: `DB::select(`, `whereRaw(` with interpolated variables are findings; bindings array `[$x]` is safe.
- File uploads: `mimes:`, `max:` rules; `Storage::putFile` with server-generated names.

## Auth
- Built-in guards: `web` (session), `api` (token). `auth:sanctum` for SPA and personal tokens; Passport for OAuth2 servers. Check route groups for missing `auth` middleware.
- Policies and gates: `$this->authorize('update', $post)` in controllers, `Gate::define`, `Policy` classes registered via auto-discovery. Object-level checks missing on `find($id)` routes are a finding (IDOR).
- Route model binding with scoped bindings (`->scopeBindings()`) for nested resources.
- Password hashing: `Hash::make` uses bcrypt or argon2id by config; `md5`/`sha1` for passwords is a finding.
- `Hash::check` for verification; `hash_equals` for raw tokens.

## Error handling
- `bootstrap/app.php` `->withExceptions(...)` (Laravel 11+) or `app/Exceptions/Handler.php` (older). `APP_DEBUG=true` in production exposes stack traces.
- Return JSON for API routes; do not expose SQL errors or `QueryException` messages.
- Validation errors return 422 with `errors`; this is intended.

## Rate limiting
- `RateLimiter::for('api', fn ...)` in `AppServiceProvider` or routes with `->middleware('throttle:60,1')`. Apply to login, password reset and OTP routes.
- Behind proxies set `TrustProxies` in `bootstrap/app.php` (`trustProxies(at: ...)`).

## Security headers, CORS and CSRF
- CORS: `config/cors.php` with explicit `allowed_origins`; `'*'` with `supports_credentials` true is a finding.
- CSRF: `VerifyCsrfToken` middleware for web routes; excluded routes must be webhooks with signature verification, not general APIs.
- Cookies: `config/session.php` `secure`, `http_only`, `same_site`.

## Secrets and config
- `APP_KEY` must be set and not committed in `.env.example` with a real value. `APP_ENV=production` and `APP_DEBUG=false` for production.
- Use `config()` and `env()` only inside `config/` files; calling `env()` outside config breaks config caching.

## Database, transactions and pooling
- `DB::transaction(function () { ... })` or `DB::beginTransaction()` with `commit`/`rollBack`. Lock with `lockForUpdate()` for read-modify-write.
- Migrations: `php artisan migrate --force` as a deploy step; destructive migrations need review. Avoid editing old migrations.
- Pooling: PHP-FPM workers are the concurrency unit; set `DB_*` persistent connections carefully (`PDO::ATTR_PERSISTENT`).

## Logging and observability
- `Log::info`, `Log::error` with channels in `config/logging.php`; avoid logging request bodies with passwords or tokens.
- Health: Laravel 11 provides `/up` via `health` in `bootstrap/app.php`; verify.

## Webhooks and queues
- Verify signatures on the raw body (`$request->getContent()`) with `hash_equals`. Replay protection with timestamp tolerance.
- Queues: `ShouldQueue` jobs, `$tries`, `$backoff`, `failed()`; Horizon for Redis. Jobs must be idempotent.

## Multi-tenancy
- Stancl/tenancy or manual `tenant_id` scoping with global scopes (`booted()` + `addGlobalScope`). Missing scope on a model with `tenant_id` is a finding.

## Dangerous APIs to search
- `eval(`, `unserialize(` on user input (use `allowed_classes`), `exec(`, `shell_exec(`, `system(`, `passthru(` with input.
- `Storage::disk('local')->get($userPath)` path traversal.
- `redirect($request->input('url'))` open redirect.
- `Http::withoutVerifying()` disables TLS verification.
- `APP_DEBUG` and `dd(`/`dump(` left in code.

## Common false positives
- `$request->all()` used only for logging or as a read-only filter.
- `whereRaw` with constant SQL and bindings.
- Test factories with fake credentials.

## Verify against current docs
- Laravel version support dates and bootstrap/app.php API.
- Whether Sanctum or Passport fits the auth model.
