# FastAPI guidance for QualityGuard

Verify identifiers and defaults against current FastAPI and Pydantic docs before reporting.

## Where the code lives
- App: `FastAPI(` in `app/main.py` or `main.py`; routers via `APIRouter(` in `app/routers/` or `api/`.
- Schemas: `BaseModel` subclasses in `schemas.py`, `models/`.
- Dependencies: `Depends(`, `Security(` functions in `deps.py`, `dependencies.py`.
- DB: `create_async_engine`, `async_sessionmaker`, `alembic/`.
- Settings: `pydantic_settings.BaseSettings`.

## Request validation
- Request bodies and query/path params are validated by Pydantic. Constrain them: `Field(max_length=, ge=, le=)`, `Query(max_length=)`, `Path(...)`.
- `model_config = ConfigDict(extra="forbid")` rejects unknown fields. Without it, extra keys are silently dropped (valid but weaker).
- `response_model=` filters returned data; a route without it can leak ORM fields.
- Raw body access (`await request.body()`) bypasses validation; check it is used only for webhooks or uploads with its own checks.
- Uploads: `UploadFile` with a declared size limit enforced in code; FastAPI itself does not cap multipart size by default in older setups, so verify the server or proxy limit.

## Auth
- `fastapi.security`: `OAuth2PasswordBearer`, `HTTPBearer`, `APIKeyHeader`. Protect routes with `Depends(get_current_user)` or `dependencies=[Depends(...)]` on the router.
- Router-level `dependencies=` covers all routes in that router; check that routes added later or in other routers are covered.
- JWT: PyJWT or `python-jose` with `algorithms=[...]` pinned. Reject `alg: none`.
- Password hashing: `pwdlib`, `argon2-cffi`, or `bcrypt`. `passlib` is unmaintained.
- Authorization checks belong in dependencies or service functions; resource ownership must be checked against the loaded record.

## Error handling
- Raise `HTTPException(status_code=..., detail=...)` for expected errors. Do not put exception messages or tracebacks into `detail` for 5xx.
- Global handlers: `@app.exception_handler(RequestValidationError)` and `@app.exception_handler(Exception)`. Overriding the validation handler to hide field details is valid; removing it entirely is not a finding.
- Unhandled exceptions return 500 `Internal Server Error` with no body detail by default; a custom generic handler is valid.

## Rate limiting
- `slowapi`: `Limiter(key_func=get_remote_address)`, `@limiter.limit("5/minute")` on the route; the route must take a `request: Request` parameter.
- Proxy IP: run uvicorn with `--proxy-headers` and `--forwarded-allow-ips` set to the proxy address, otherwise every client shares one key.
- Valid alternative: limits at the ingress or gateway.

## Lifecycle and config
- Use `lifespan` (`@asynccontextmanager`) for engine creation and disposal; `@app.on_event` is deprecated.
- `FastAPI(docs_url=None, redoc_url=None, openapi_url=None)` in production is a valid hardening choice, not a required one.
- Settings: `BaseSettings` reads env; validate required secrets at startup.

## Middleware and CORS
- `CORSMiddleware` with explicit `allow_origins`; `allow_origins=["*"]` with `allow_credentials=True` is invalid and a finding.
- `TrustedHostMiddleware` with explicit `allowed_hosts` is a valid host-header control.
- `GZipMiddleware` on responses containing secrets with user-controlled content can enable compression side channels; low priority.

## Database, transactions, pooling
- Async SQLAlchemy: `create_async_engine(url, pool_size=, max_overflow=, pool_pre_ping=True)`. Pool size times worker count must fit DB limits.
- Sessions via dependency: `async with session.begin():` for a transaction; the dependency must close the session in `finally` or via context manager.
- Blocking drivers (sync SQLAlchemy, `requests`) inside `async def` routes block the event loop; use `def` routes (run in threadpool) or async clients.
- Migrations: Alembic `upgrade head` as deploy step, not at import time.

## Health checks
- `/healthz` (liveness, no DB) and `/readyz` (DB ping with `SELECT 1` and a short timeout). Keep them unauthenticated but non-sensitive.

## Logging
- Use `logging.config.dictConfig` or `structlog`. Access logs from uvicorn; redact `Authorization` headers.
- Middleware that logs request bodies is a finding when bodies contain credentials or PII.

## Tenancy
- Derive tenant ID from the authenticated principal in a dependency; never from an unvalidated header or body alone.
- Postgres RLS: set `SET LOCAL app.tenant_id` inside the request transaction. See the postgresql adapter.

## Webhooks
- Read `await request.body()` once and verify HMAC over those bytes before `json.loads`. Parsing into a Pydantic model and re-serializing is a finding.
- Use `hmac.compare_digest`; enforce timestamp tolerance.

## Background work and queues
- `BackgroundTasks` runs after the response in the same process; it is lost on crash or restart. Use a real queue (Celery, Dramatiq, arq, RQ) for work that must complete.
- Check idempotency for webhook-triggered tasks.

## Common false positives
- Routes using `Depends` with a function that performs auth internally.
- `def` (sync) routes with blocking DB calls: correct, because FastAPI runs them in a threadpool.
- `docs_url` left enabled in internal-only services.

## Verify against current docs
- Current slowapi decorator signature.
- `CORSMiddleware` credential rules.
- Pydantic v2 `ConfigDict` keys.
