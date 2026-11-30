# Ruby on Rails guidance for QualityGuard

Verify method names, config keys and gem APIs against current Rails and gem docs before reporting.

## Where the code lives
- Routes: `config/routes.rb`; controllers in `app/controllers/`, API controllers often under `app/controllers/api/`.
- Models and validations: `app/models/`, `validates`, `validate`, `before_save`; schema in `db/schema.rb` or `db/structure.sql`.
- Strong parameters: `params.require(...).permit(...)` in controllers or `*_params` methods.
- Config: `config/application.rb`, `config/environments/*.rb`, `config/initializers/`, `config/credentials.yml.enc`, `config/master.key` (must not be committed).
- Jobs: `app/jobs/`, Sidekiq workers, Solid Queue config.
- Policies: `app/policies/` (Pundit), `app/models/ability.rb` (CanCanCan).

## Request validation
- Strong parameters: `permit` only expected keys; `params.permit!` or `to_unsafe_h` passed to models is a mass-assignment finding.
- Model validations: `validates :email, presence: true, format: ...`; database constraints (`null: false`, unique indexes, foreign keys) are also validation and should exist for critical fields.
- SQL: `where("name = '#{x}'")` is injection; `where("name = ?", x)` or hash conditions are safe. Check `order(params[...])` and `pluck` with user input.
- `find_by_sql` and `connection.execute` with interpolation are findings.
- Content type and size: `config.action_dispatch.` limits and upload validations for `ActiveStorage` (`content_type`, `byte_size`).

## Auth
- Rails 8 generates `authentication` concern with `has_secure_password`, sessions table and rate-limit on sign-in (`rate_limit to:`). Devise is common in older apps.
- `before_action :authenticate_user!` (Devise) or the generated `require_authentication` must cover every controller that is not public. `skip_before_action` for auth is a finding unless documented.
- Authorization: Pundit `authorize @record` in each action; `policy_scope` for index lists. Missing authorization on `find(params[:id])` is an IDOR finding.
- `has_secure_password` uses bcrypt; plain `Digest::MD5` for passwords is a finding.
- Compare tokens with `ActiveSupport::SecurityUtils.secure_compare`.

## Error handling
- `config.consider_all_requests_local = false` in production; `rescue_from` in `ApplicationController` for typed errors (`ActiveRecord::RecordNotFound` to 404).
- API responses must not include backtraces. `config.action_dispatch.show_exceptions` configuration per version.

## Rate limiting
- `rack-attack` throttles in `config/initializers/rack_attack.rb`; Rails 7.2+ `rate_limit to:, within:` in controllers. Apply to login, password reset, OTP and API routes.
- Behind proxies set `config.action_dispatch.trusted_proxies` so client IP is correct.

## Security headers, CORS, CSRF
- `protect_from_forgery` (default in ApplicationController) must not be skipped on session-authenticated controllers. API controllers that use token auth may use `protect_from_forgery with: :null_session`; verify they do not authenticate by cookie.
- `rack-cors` with explicit origins in `config/initializers/cors.rb`; `origins '*'` with `credentials: true` is a finding.
- `config.force_ssl = true` in production. Cookies: `secure`, `httponly`, `same_site`.

## Secrets and config
- Credentials: `Rails.application.credentials` with `config/master.key` excluded from git. `secret_key_base` from credentials or `SECRET_KEY_BASE` env in production.
- `Rails.application.secrets` is deprecated; flag remaining uses.

## Database, transactions, pooling
- `ActiveRecord::Base.transaction do ... end`; nested `transaction(requires_new: true)` for savepoints. `with_lock` (`SELECT ... FOR UPDATE`) for read-modify-write. `update_counters` / `increment!` for atomic counters.
- Optimistic locking: `lock_version` column (`ActiveRecord::StaleObjectError`).
- Pool: `database.yml` `pool:` must cover threads per process (`RAILS_MAX_THREADS`) times processes; match server `max_connections`.
- Migrations: `strong_migrations` gem flags unsafe changes (locking index creation, NOT NULL without default); destructive changes need a deploy plan.
- `disable_ddl_transaction!` needed for concurrent index creation.

## Logging and observability
- Filter sensitive params: `config.filter_parameters += [:password, :token, ...]`.
- Health check: `rails/health#show` at `/up` (Rails 7.1+), verify the route exists.
- Use structured logging (`lograge`, `semantic_logger`); do not log full request bodies.

## Background jobs and webhooks
- ActiveJob with Sidekiq, Solid Queue, or GoodJob. Set retry and discard policies; jobs must be idempotent.
- Webhook signature checks use the raw body (`request.raw_post`) and `ActiveSupport::SecurityUtils.secure_compare`. Skipping CSRF only for signed webhook endpoints is valid.
- Replay protection with timestamp windows and a stored event id.

## Multi-tenancy
- `acts_as_tenant` or `apartment` gems, or `default_scope`/explicit `where(tenant_id:)`. `default_scope` is discouraged; check unscoped lookups (`Model.unscoped`, `find` on global ids).

## Dangerous APIs to search
- `send(params[...])`, `constantize` on user input, `public_send` with user method names.
- `YAML.load` (use `YAML.safe_load`), `Marshal.load` on untrusted data, `eval`, `instance_eval` with user strings.
- `system`, backticks, `%x()` with interpolation; `open(user_input)` (command injection in older Ruby).
- `redirect_to params[:url]` open redirect; use `url_from` or allowlists.
- `html_safe` / `raw` on user content (XSS).

## Common false positives
- `skip_forgery_protection` on webhook controllers that verify signatures.
- `where` with hash conditions and `?` placeholders.
- Test helpers and `config/environments/test.rb` settings.

## Verify against current docs
- Rails version support, `rate_limit` availability, and built-in authentication generator output.
- Gem versions for pundit, rack-attack, and strong_migrations.
