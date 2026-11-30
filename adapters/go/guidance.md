# Go guidance for QualityGuard

Verify identifiers and defaults against current Go, router and library docs before reporting.

## Where the code lives
- Entry: `main.go`, `cmd/<name>/main.go`. Handlers in `internal/http/`, `handlers/`, `api/`.
- Config: `os.Getenv`, `os.LookupEnv`, `config/`.
- DB: `database/sql`, `pgxpool`, `sqlc` generated code in `db/`, migrations in `migrations/`.
- Tests: `*_test.go`.

## Server timeouts and limits
- Use an explicit `http.Server{ReadHeaderTimeout, ReadTimeout, WriteTimeout, IdleTimeout, MaxHeaderBytes}`; `http.ListenAndServe` with the zero-value server has no timeouts (finding for internet-facing services).
- Body limits: `http.MaxBytesReader(w, r.Body, n)` before decoding. Missing limit on JSON decoding is a finding.
- `http.DefaultClient` has no timeout; outbound calls should use a client with `Timeout` or a context deadline.

## Request validation
- `json.NewDecoder(r.Body)` with `DisallowUnknownFields()` for strict input.
- `github.com/go-playground/validator/v10` with `validate.Struct(req)` and struct tags (`validate:"required,email,max=255"`). Calling it is required; tags alone do nothing.
- Path and query values: `strconv.Atoi` errors must be checked and bounded.
- `r.ParseForm` / `r.FormValue` on untrusted input require size limits.

## Auth middleware
- Pattern: `func(next http.Handler) http.Handler` middleware; check that it is applied to the route group, not only some routes.
- JWT: `github.com/golang-jwt/jwt/v5`, `jwt.Parse(token, keyFunc, jwt.WithValidMethods([]string{"HS256"}))`. Missing `WithValidMethods` with HMAC/RSA mixing is a finding.
- Secret comparison: `crypto/subtle.ConstantTimeCompare` or `hmac.Equal`.
- Password hashing: `golang.org/x/crypto/bcrypt` or `golang.org/x/crypto/argon2`. Plain `sha256` for passwords is a finding.
- Tokens: `crypto/rand`. `math/rand` for tokens or IDs is a finding.
- Authorization: check the resource owner or tenant after loading the record.

## Error handling
- Never ignore returned errors (`_ = f()` on errors that matter, or unchecked `Close` on writes).
- Wrap with `fmt.Errorf("context: %w", err)`; compare with `errors.Is` / `errors.As`.
- Do not write `err.Error()` into responses for 5xx; map to a generic message and log the detail.
- Recovery middleware for panics: `recover()` in a handler goroutine only covers that goroutine; panics in spawned goroutines crash the process.
- Chi: `middleware.Recoverer`; gin: `gin.Recovery()`; echo: `middleware.Recover()`.

## Rate limiting
- `golang.org/x/time/rate`: `rate.NewLimiter(r, burst)`; per-client limiter maps need eviction, or they grow without bound (finding).
- Behind a proxy, derive IP from `X-Forwarded-For` only when the proxy is trusted; otherwise an attacker spoofs the header to bypass limits.
- Routers: `httprate` (chi), `ulule/limiter`, gin/echo middleware packages.

## Database, transactions, pooling
- `database/sql`: `db.SetMaxOpenConns`, `db.SetMaxIdleConns`, `db.SetConnMaxLifetime`, `db.SetConnMaxIdleTime`. Unbounded `MaxOpenConns` (default 0) is a finding under load.
- `pgxpool`: `pgxpool.ParseConfig` with `MaxConns`, `MaxConnLifetime`, then `pgxpool.NewWithConfig`.
- Transactions: `tx, err := db.BeginTx(ctx, nil)`; `defer tx.Rollback()` (safe after commit) and `tx.Commit()` checked.
- SQL: placeholders `$1` (pgx, lib/pq) or `?` (MySQL, SQLite). `fmt.Sprintf` building SQL is a finding. `sqlc` generated code is safe.
- Use `QueryContext`, `ExecContext` with the request context so queries cancel with the client.
- Migrations: `golang-migrate`, `goose`, `atlas`, `sql-migrate`, run as deploy step.

## Logging
- `log/slog` with `slog.NewJSONHandler`; `zap` and `zerolog` are valid. `log.Printf` in request paths is weaker, not automatically a finding.
- Redact `Authorization` and token fields; do not log request bodies with credentials.

## Health checks
- `/healthz` (process up) and `/readyz` with `db.PingContext(ctx)` and a short timeout.

## Secrets and config
- `os.Getenv` with validation at startup; missing required secrets should fail the process.
- Hardcoded keys in source or in `_test.go` used by non-test code are findings.
- `InsecureSkipVerify: true` in `tls.Config` is a finding outside tests.

## Injection and command execution
- `exec.Command("sh", "-c", ...)` with interpolated input: finding. `exec.Command(name, args...)` with fixed names is valid.
- `html/template` escapes by context; `text/template` for HTML output is a finding.
- `filepath.Join(base, userInput)` with `os.Open`: check the result stays under base (`filepath.Rel` or `os.Root` from Go 1.24).

## Graceful shutdown
- `signal.NotifyContext(ctx, os.Interrupt, syscall.SIGTERM)`, then `srv.Shutdown(shutdownCtx)`; close DB pools after.

## Webhooks
- Read the body with `io.ReadAll(http.MaxBytesReader(...))`; verify HMAC with `hmac.Equal`; check timestamp tolerance.

## Tenancy
- Scope every query by tenant ID from authenticated context; Postgres RLS via `SET LOCAL app.tenant_id` inside the transaction. See postgresql adapter.

## Job queues
- `riverqueue/river`, `hibiken/asynq`, `machinery`. Check retries, idempotency and uniqueness keys.

## Common false positives
- `_ = w.Write(...)` after headers are sent, where the error cannot be reported.
- `InsecureSkipVerify` in `_test.go` files.
- `fmt.Sprintf` building SQL identifiers from compile-time constants.
- `rate.Limiter` used as a single global limiter (bounded memory).

## Verify against current docs
- Current Go minor version support and `os.Root` availability.
- golang-jwt v5 option names.
- Router middleware package names.
