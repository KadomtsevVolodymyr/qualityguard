# Python guidance for QualityGuard

Language-level concerns. Verify identifiers against current docs before reporting.

## Where the code lives
- Packaging and deps: `pyproject.toml`, `requirements*.txt`, `poetry.lock`, `uv.lock`, `Pipfile`.
- Entry points: `__main__.py`, `main.py`, `manage.py`, `[project.scripts]`.
- Config: `settings.py`, `config.py`, `.env*`, `pydantic-settings` classes.
- DB: `sqlalchemy`, `psycopg`, `alembic/`, `migrations/`.

## Input validation
- Pydantic v2: `BaseModel`, `Field(max_length=...)`, `model_config = ConfigDict(extra="forbid")`. Pydantic v1 `validator` / `parse_obj` are deprecated; mention only as a version note.
- `dataclasses` and `TypedDict` do not validate at runtime; a type hint is not validation.
- `int(x)` and `json.loads` on untrusted input need bounds checks on size and value ranges where used for allocation or loops.

## Unsafe deserialization and eval
- `pickle.loads`, `marshal.loads`, `shelve` on untrusted data: finding.
- `yaml.load(` without `Loader=yaml.SafeLoader`: finding. `yaml.safe_load` is the valid form.
- `eval(`, `exec(`, `compile(` on input: finding.
- `jsonpickle`, `dill` on untrusted input: finding.

## Command execution
- `os.system(`, `subprocess.*(..., shell=True)` with interpolated strings: finding. `subprocess.run([...])` with argument lists is valid.
- `os.popen` with user input: finding.

## SQL and injection
- f-strings, `%` or `.format` building SQL text: finding. Parameters via `cursor.execute(sql, params)` (psycopg uses `%s` or `%(name)s`), or SQLAlchemy `text()` with bound params.
- `sqlalchemy.text(f"...")` is a finding.

## Paths and files
- `os.path.join(base, user_input)` followed by open: check for traversal; `pathlib.Path.resolve()` then `is_relative_to(base)` is the valid check.
- `tarfile.extractall` and `zipfile.extractall` without member filtering: finding; use `filter="data"` (Python 3.12+ and backported to 3.8+ security releases).

## Auth and crypto
- Password hashing: `argon2-cffi` (`PasswordHasher`), `bcrypt`, or `hashlib.scrypt`. Plain `hashlib.sha256` or `md5` for passwords: finding.
- Tokens: `secrets.token_urlsafe` or `secrets.token_hex`. `random` module for tokens: finding.
- Comparison of secrets: `hmac.compare_digest`. `==` on tokens or signatures is a finding.
- JWT (PyJWT): `jwt.decode(token, key, algorithms=[...])` must pin algorithms; `options={"verify_signature": False}` is a finding outside tests.
- TLS: `requests`/`httpx` with `verify=False` is a finding; `ssl._create_unverified_context` likewise.

## Outbound HTTP and timeouts
- `requests.get` without `timeout=`: finding. `httpx` default timeout is 5s and is valid; verify configured client.
- `urllib.request.urlopen` without `timeout`: finding.

## Error handling and logging
- Bare `except:` or `except Exception: pass`: finding when it swallows auth or DB failures.
- `logger.exception(...)` inside `except` keeps traceback; `print` for errors in services is a finding.
- Logging: stdlib `logging` with `logging.config.dictConfig`; `structlog`; `loguru`. Redact tokens and passwords; do not log whole request bodies.
- `traceback` output to HTTP responses is a finding.

## Secrets and config
- `os.environ["KEY"]` fails fast when missing (valid); `os.environ.get("KEY", "default-secret")` with a real-looking default is a finding.
- `pydantic-settings` `BaseSettings` is valid config loading.

## Database pooling and transactions
- SQLAlchemy: `create_engine(url, pool_size=, max_overflow=, pool_pre_ping=True)`; async via `create_async_engine`. Pool size times worker count must stay under server limits.
- Transactions: `with session.begin():` or `with engine.begin() as conn:`. Explicit `commit` after partial failure without rollback is a finding.
- psycopg 3: `psycopg_pool.ConnectionPool`; `with conn.transaction():`.
- Migrations: Alembic `alembic upgrade head` as deploy step; `create_all` in production is a finding.

## Health, shutdown, concurrency
- Health endpoints belong in the framework adapter; check that liveness does not query the DB.
- Blocking I/O in async code (`requests`, `time.sleep`) inside `async def`: finding.
- Background threads or processes need graceful shutdown on SIGTERM.

## Webhooks and queues
- Verify HMAC over raw bytes with `hmac.compare_digest`, with timestamp tolerance.
- Queues: Celery (`task_acks_late`, `autoretry_for`), RQ, Dramatiq, Huey. Check idempotency and retry bounds.

## Common false positives
- `subprocess` calls with fixed argument lists and no user input.
- `pickle` used only on locally produced cache files under the app's control; still note but lower severity.
- `assert` in tests or in code paths not used for auth.
- `verify=False` inside test fixtures for local mock servers.

## Verify against current docs
- Pydantic v2 config keys.
- `tarfile` `filter` availability across patch releases.
- PyJWT algorithm handling defaults.
