# Django guidance for QualityGuard

Verify identifiers and defaults against current Django and DRF docs before reporting.

## Where the code lives
- Settings: `settings.py` or `settings/` package (`base.py`, `prod.py`); `manage.py`.
- URLs: `urls.py`; views `views.py`, `views/`; DRF `serializers.py`, `viewsets.py`.
- Models and managers: `models.py`; migrations `*/migrations/`.
- Auth: `AUTH_USER_MODEL`, `django.contrib.auth`.

## Production settings
- `DEBUG = False` in production; `DEBUG = True` hardcoded is a finding.
- `SECRET_KEY` from environment; a literal key in settings is a finding.
- `ALLOWED_HOSTS` explicit; `["*"]` is a finding.
- `SECURE_SSL_REDIRECT`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `SECURE_HSTS_SECONDS`, `SECURE_PROXY_SSL_HEADER` (when behind a TLS-terminating proxy), `CSRF_TRUSTED_ORIGINS` for HTTPS origins.
- `SECURE_CONTENT_TYPE_NOSNIFF` and `X_FRAME_OPTIONS` default on; verify.
- Settings may be split by environment; a missing override in prod is the finding, not the base file.

## Request validation
- Forms: `forms.Form` and `ModelForm` validate and clean input. Views that read `request.POST` directly without a form are a finding for untrusted fields.
- DRF: `Serializer` / `ModelSerializer` with explicit `fields` (not `__all__`) and `read_only_fields`. `__all__` plus writable sensitive fields (for example `is_staff`) is a finding.
- Model-level `full_clean()` is not called by `save()`; check that API writes validate.

## Auth and authorization
- Views: `@login_required`, `LoginRequiredMixin`, `PermissionRequiredMixin`.
- DRF: set `DEFAULT_PERMISSION_CLASSES` to `IsAuthenticated` (or stricter) and override per view; `AllowAny` on a view is valid when intended.
- Object-level: `has_object_permission` in custom permissions, and queryset filtering by owner or tenant. `get_object()` alone does not enforce ownership.
- Password hashing: Django's default PBKDF2 or Argon2 via `PASSWORD_HASHERS`; custom weak hashers are a finding.
- `@csrf_exempt` on session-authenticated views is a finding; DRF token/JWT APIs may be exempt when they do not use cookies.
- Session auth in DRF requires CSRF; `SessionAuthentication` with `@csrf_exempt` is a finding.

## Error handling
- `handler404`, `handler500`, `handler403` in root `urls.py`; templates must not show tracebacks with `DEBUG=False`.
- DRF: `EXCEPTION_HANDLER` setting; `APIException` subclasses for controlled errors.
- `logger.exception` in views keeps the traceback in logs.

## Rate limiting
- DRF throttling: `DEFAULT_THROTTLE_CLASSES` with `AnonRateThrottle`, `UserRateThrottle`, `ScopedRateThrottle` and `DEFAULT_THROTTLE_RATES`. Uses the cache backend; use a shared cache (Redis or Memcached) in multi-process deployments, not `LocMemCache`.
- `django-ratelimit`: `@ratelimit(key="ip", rate="5/m", block=True)`.
- Behind a proxy, `REMOTE_ADDR` is the proxy; configure `SECURE_PROXY_SSL_HEADER` and trusted forwarded header handling deliberately.

## SQL and injection
- ORM queries are parameterized. Findings: `.raw(` with f-strings, `.extra(where=[...])` with interpolation, `RawSQL(` with user input, `cursor.execute(f"...")`.
- `cursor.execute(sql, params)` with `%s` placeholders is valid.

## Templates and XSS
- Autoescape is on by default. Findings: `mark_safe(` on user data, `|safe` filter, `{% autoescape off %}`, `format_html` misuse.
- `render_template` through `Template(user_string)` is server-side template injection.

## Database, transactions, pooling
- `transaction.atomic` decorator or context manager; `select_for_update()` inside `atomic` for row locks.
- `ATOMIC_REQUESTS = True` wraps views; valid but has cost on long requests.
- Pooling: Django has no built-in pool. `CONN_MAX_AGE` controls persistence; `CONN_HEALTH_CHECKS = True` (4.1+). Connection pooling is provided by PgBouncer or psycopg pool (`OPTIONS: {"pool": True}`, Django 5.1+ with psycopg 3).
- Migrations: `python manage.py migrate` as deploy step. `RunPython` data migrations need `reverse_code` or `elidable` considerations; not a security finding.
- Avoid `makemigrations` drift committed as manual edits.

## Multi-tenancy
- Shared schema: custom managers filtering by `tenant`, plus `.objects` access without tenant filter is a finding. `django-tenants` schema-per-tenant is a valid design.
- Postgres RLS: set session variable per request with `connection.cursor()` inside `atomic`. See postgresql adapter.

## Secrets and config
- `django-environ` or `os.environ`; secrets not committed. Check `DATABASES` password literals.

## Logging
- `LOGGING` dict with handlers; `django.security` logger for security events. Do not log `request.POST` containing passwords.
- Sentry SDK is a valid error reporter; ensure `send_default_pii` is off.

## Health checks
- `django-health-check` or a minimal view returning 200 without DB dependency for liveness.

## Webhooks
- Use `request.body` (raw bytes) before accessing `request.POST`; verify HMAC; mark the view `@csrf_exempt` only with signature verification present.
- Use `hmac.compare_digest`.

## Job queues
- Celery (`celery.shared_task`), django-q2, RQ, Dramatiq. Check idempotency, `acks_late`, retry limits; dispatch with `transaction.on_commit` to avoid enqueueing uncommitted rows.

## Common false positives
- `@csrf_exempt` on DRF token-authenticated APIs without cookies.
- `DEBUG = True` inside `settings/dev.py` only loaded locally.
- `.raw()` with fully constant SQL.
- `mark_safe` on constant HTML strings.

## Verify against current docs
- Current LTS version and Python support.
- Django 5.1+ psycopg pool option names.
- DRF throttle settings keys.
