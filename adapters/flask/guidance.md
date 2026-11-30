# Flask guidance for QualityGuard

Verify identifiers and defaults against current Flask and extension docs before reporting.

## Where the code lives
- App factory: `create_app(` in `app/__init__.py` or `app.py`; `Flask(__name__)`.
- Routes: `@app.route`, `@bp.route`, `Blueprint(` in `routes/`, `views/`, `blueprints/`.
- Config: `app.config[...]`, `config.py`, `.env*`.
- DB: `Flask-SQLAlchemy` (`db = SQLAlchemy()`), `migrations/` from Flask-Migrate.

## Request validation
- Flask does not validate by itself. Common choices: `marshmallow` (`Schema.load`), `pydantic` models, `wtforms` (`FlaskForm`), `flask-smorest` (marshmallow-backed).
- `request.get_json()` returns `None` or raises on bad input; `request.get_json(silent=True)` returning None must be handled.
- `request.args`, `request.form`, `request.json` used directly in SQL or file paths are findings.
- Upload size: `MAX_CONTENT_LENGTH` in config caps request size; absence is a finding for upload routes.

## Auth
- Flask-Login: `@login_required`, `LoginManager`; `user_loader` must return None for unknown IDs.
- Flask-JWT-Extended: `@jwt_required()`, `get_jwt_identity()`; pin algorithm via `JWT_ALGORITHM`; set `JWT_SECRET_KEY` from env.
- `before_request` hooks on a blueprint apply only to that blueprint; global auth in `app.before_request` covers all, so check for exceptions list.
- Authorization: check ownership in the handler or service after loading the record.
- Password hashing: `werkzeug.security.generate_password_hash` (scrypt or pbkdf2 by default in recent Werkzeug) is valid; plain hashes are findings.
- Comparison of tokens: `hmac.compare_digest`.

## Error handling
- `@app.errorhandler(HTTPException)` and `@app.errorhandler(Exception)` return JSON or generic pages; `app.run(debug=True)` in production is a finding (Werkzeug debugger allows code execution).
- Blueprint-scoped `@bp.errorhandler` only applies to that blueprint.
- `abort(code)` for expected errors.
- Use `app.logger.exception` in handlers that swallow errors.

## Rate limiting
- Flask-Limiter: `Limiter(get_remote_address, app=app, default_limits=[...], storage_uri=...)`, `@limiter.limit("5/minute")`. In-memory storage is per process; set a Redis `storage_uri` for multi-worker deployments.
- Behind a proxy: `werkzeug.middleware.proxy_fix.ProxyFix` with correct `x_for` count; without it, remote addr is the proxy.

## Security configuration
- `SECRET_KEY` from environment; a literal key in code is a finding.
- `SESSION_COOKIE_SECURE`, `SESSION_COOKIE_HTTPONLY` (default True), `SESSION_COOKIE_SAMESITE`.
- `flask-talisman` or manual headers for CSP, HSTS.
- CORS: `flask-cors` with explicit origins; `origins="*"` with `supports_credentials=True` is a finding.

## Templates and injection
- Jinja autoescape is on for `.html` templates. Findings: `render_template_string` with user input (SSTI), `Markup(user_input)`, `|safe` on user data.
- `send_file` / `send_from_directory` with user-controlled path: check `safe_join` or `send_from_directory` (which validates).

## SQL and database
- Flask-SQLAlchemy ORM is parameterized. Findings: `db.session.execute(text(f"..."))`, `engine.execute` string concatenation.
- Transactions: `db.session.commit()` at end of unit of work; `db.session.rollback()` in error paths. Teardown: `@app.teardown_appcontext` calls `db.session.remove()`.
- Pooling: SQLAlchemy `engine_options={"pool_size":..., "max_overflow":..., "pool_pre_ping": True}`. Pool size times worker count must fit DB limits.
- Migrations: `flask db upgrade` (Flask-Migrate) as deploy step; `db.create_all()` at request time or startup in production is a finding.

## Deployment
- `app.run(debug=True)` and `FLASK_DEBUG=1` in production: finding.
- Use Gunicorn or uWSGI with request timeout set (`--timeout`); default worker timeouts are finite but check.

## Health checks
- `/healthz` route without DB dependency; `/readyz` with a `SELECT 1` under a short timeout.

## Logging
- `logging.config.dictConfig` or `app.logger`; `structlog` is valid. Redact `Authorization` and passwords in request logging.
- `request.get_data()` logged in middleware is a finding when it includes credentials.

## Tenancy
- Derive tenant from the authenticated user, not request parameters alone. Postgres RLS: `SET LOCAL app.tenant_id` in the transaction. See postgresql adapter.

## Webhooks
- Use `request.get_data(cache=True)` before `request.get_json()`; verify HMAC over raw bytes; `hmac.compare_digest`; timestamp tolerance.
- CSRF: `flask-wtf` CSRFProtect must exempt only signature-verified webhook routes.

## Background work
- Celery, RQ, Dramatiq. Dispatching inside a request without idempotency or retry handling is a finding for critical work.

## Common false positives
- `debug=True` in `if __name__ == "__main__":` for local dev only, when the production entrypoint is Gunicorn.
- `render_template_string` with constant template strings.
- `ProxyFix` configured with the actual proxy count.

## Verify against current docs
- Flask-Limiter and Flask-JWT-Extended current APIs.
- Werkzeug default password hash method.
- Flask 3.x config key names.
