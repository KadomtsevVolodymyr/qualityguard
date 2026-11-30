# PostgreSQL guidance for QualityGuard

Verify identifiers and defaults against current PostgreSQL docs before reporting.

## Where the code lives
- Schema and migrations: `migrations/`, `db/migrate/`, `prisma/schema.prisma`, `drizzle/`, `flyway`/`V*__*.sql`, `alembic/versions/`.
- Connection config: `DATABASE_URL`, `PGHOST`/`PGPASSWORD`, `postgresql://` strings in config and compose files.
- Queries: repository or DAO layers, raw SQL in `*.sql`, ORM query builders.
- Policies: `CREATE POLICY`, `ENABLE ROW LEVEL SECURITY` in migrations.

## Request validation (at the data layer)
- Use bound parameters only: `$1` placeholders with `pg`, `psycopg` `%s`, `asyncpg` `$1`, JDBC `?`. Flag string concatenation or interpolation into SQL text, including identifiers and `ORDER BY` columns (use an allowlist for identifiers).
- Constraints as validation: `NOT NULL`, `CHECK`, `UNIQUE`, foreign keys, enum types or lookup tables. Missing constraints on fields the app treats as required are a finding.
- Parameterized `LIKE` patterns must escape `%` and `_` from user input when exact match is meant.

## Auth and access control
- Least-privilege roles: app role should not be a superuser or table owner; use `GRANT` on specific schemas and tables. `REVOKE ALL ON SCHEMA public FROM PUBLIC` is the hardened baseline on older versions.
- Row-level security: `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` plus `FORCE ROW LEVEL SECURITY` for owner-accessed tables; `CREATE POLICY ... USING (...) WITH CHECK (...)`. A policy without `WITH CHECK` on write commands lets updates move rows out of scope.
- Session context: `set_config('app.tenant_id', $1, true)` (transaction-local) is the usual way to feed the tenant into policies; using session-level `false` with pooled connections leaks context across requests.
- Valid alternatives that are not missing RLS: tenant filtering in every repository query when the app is the only client and tests cover it; separate schemas per tenant.

## Error handling
- Map SQLSTATE codes: `23505` unique violation, `23503` foreign key, `23514` check, `40001` serialization failure, `40P01` deadlock. Retry only `40001` and `40P01`, with a bounded count.
- Do not return raw SQL errors or `detail` fields to clients.

## Transactions and isolation
- Multi-statement writes that must be atomic run in `BEGIN ... COMMIT` on one connection. Pool-level `query('BEGIN')` is a bug.
- Read-modify-write: use `SELECT ... FOR UPDATE`, atomic `UPDATE ... SET x = x + $1`, or `INSERT ... ON CONFLICT`. Default `READ COMMITTED` does not prevent lost updates.
- `SERIALIZABLE` requires retry logic on `40001`.
- Long transactions holding locks or `idle in transaction` sessions are a finding.

## Pooling and connections
- Pool size times replica count must stay under `max_connections` minus reserved superuser connections. Use PgBouncer (transaction pooling) or built-in pool settings in the driver.
- PgBouncer transaction mode breaks session features: prepared statements (unless supported by the version), `SET` without `LOCAL`, advisory session locks, `LISTEN`.
- Set `statement_timeout`, `idle_in_transaction_session_timeout`, and `connect_timeout` at role or connection level.

## Migrations
- Keep migrations forward-only and idempotent where the tool allows; check for destructive changes (`DROP COLUMN`, `DROP TABLE`, `ALTER COLUMN TYPE`) without a deploy plan.
- Adding a column with a volatile default or `NOT NULL` without default locks the table on older versions; PG 11+ handles non-volatile defaults without rewrite.
- `CREATE INDEX` on large tables should use `CONCURRENTLY` in a non-transactional migration.
- Use `lock_timeout` in migrations to avoid queueing behind long transactions.

## Tenancy
- Tenant key on every tenant-owned table, indexed as leading column of common indexes, enforced by RLS or repository scoping. Cross-tenant foreign keys are a finding.

## Secrets and TLS
- Credentials in environment or secret store, not in committed DSNs. Require `sslmode=verify-full` for remote servers; `sslmode=disable` or `require` without CA verification is a finding for production.

## Logging and observability
- Enable `log_min_duration_statement` for slow queries; avoid logging statement parameters containing personal data.
- Use `application_name` to identify services in `pg_stat_activity`.
- Health checks: `SELECT 1` through the pool, with a timeout; liveness should not depend on the database.

## Backups and recovery
- Check for documented backup policy: `pg_dump` schedules, managed snapshots, PITR (WAL archiving). Absence of any backup definition in a production repo is a finding only if the repo owns the database infrastructure.

## Common false positives
- `format()`-built identifiers from constant allowlists are safe.
- Test fixtures with `TRUNCATE` or superuser roles in local compose files.
- `CREATE TABLE IF NOT EXISTS` in seed scripts.

## Verify against current docs
- Supported major versions and EOL dates.
- Driver parameter placeholder syntax for each library.
