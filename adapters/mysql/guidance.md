# MySQL and MariaDB guidance for QualityGuard

Verify identifiers and defaults against current MySQL and MariaDB docs before reporting.

## Where the code lives
- Migrations: `migrations/`, `db/migrate/`, `prisma/`, `knex` migration folders, Flyway `V*__*.sql`, Liquibase changelogs.
- Connection config: `DATABASE_URL` with `mysql://`, `MYSQL_*` variables, compose files, Helm values.
- Queries: repositories, raw SQL, ORM query builders (`knex`, `sequelize`, `typeorm`, `gorm`, Django and Rails ORMs).

## Request validation
- Bind parameters: `?` with `mysql2` `execute` or `query(sql, values)`, `%s` with PyMySQL and mysqlclient, `?` with JDBC `PreparedStatement`. Flag concatenation into SQL, including `ORDER BY` columns and `LIMIT` values; allowlist identifiers.
- Schema-level validation: `NOT NULL`, `CHECK` (enforced in MySQL 8.0.16+; ignored in earlier versions and in MariaDB before 10.2.1), `UNIQUE`, `ENUM` or foreign keys. A `CHECK` on MySQL 5.7 is not enforced, so do not treat it as validation.
- Use `utf8mb4` with a `utf8mb4_*` collation; `utf8` (utf8mb3) cannot store all Unicode.

## Auth and access
- Least-privilege users: app user with `GRANT SELECT, INSERT, UPDATE, DELETE ON db.*`; no `GRANT ALL` or `SUPER`.
- Tenancy isolation is application-level: no native RLS. Tenant column in every tenant table and in every `WHERE`, or separate databases per tenant. Flag repository methods that take ids without tenant scope.
- Views with `SQL SECURITY DEFINER` run with the definer's rights; verify that the definer is least-privileged.

## Error handling
- Map error codes: `ER_DUP_ENTRY` (1062) unique violation, `ER_NO_REFERENCED_ROW_2` (1452) foreign key, `ER_LOCK_DEADLOCK` (1213), `ER_LOCK_WAIT_TIMEOUT` (1205).
- Retry deadlocks with a bounded count; do not return raw driver errors to clients.

## Transactions and isolation
- The default isolation level is `REPEATABLE READ` in InnoDB. Read-modify-write needs `SELECT ... FOR UPDATE` or atomic `UPDATE ... SET col = col + ?`.
- Use `INSERT ... ON DUPLICATE KEY UPDATE` for upserts; MySQL 8.0.20+ deprecates `VALUES()` in that clause in favor of aliases.
- DDL causes implicit commits; do not expect rollback of `ALTER TABLE` inside a transaction.
- Storage engine: `ENGINE=InnoDB` needed for transactions and foreign keys. MyISAM tables in new schemas are a finding.

## Pooling
- `mysql2` `createPool({ connectionLimit, queueLimit, idleTimeout })`; set `queueLimit` to avoid unbounded waiting.
- Pool size times replica count must stay under `max_connections`.
- Set `wait_timeout` and `connect_timeout`; avoid `SET SESSION` drift on pooled connections.

## Migrations
- Online schema changes: large `ALTER TABLE` locks tables on older versions; use `pt-online-schema-change`, `gh-ost`, or native online DDL (`ALGORITHM=INPLACE, LOCK=NONE`) where supported.
- Avoid destructive changes without a rollout plan; check `DROP COLUMN` and type narrowing.
- Ensure migrations run as a single deploy step, not at each replica start.

## Secrets and TLS
- Use `ssl-mode=VERIFY_IDENTITY` (MySQL client) or `sslmode` equivalents in drivers for remote servers. `ssl-mode=DISABLED` in production config is a finding.
- Credentials from environment or secret manager; never in committed DSNs.

## Logging and observability
- Enable slow query log with `long_query_time`; avoid logging parameter values containing personal data.
- Health checks: `SELECT 1` with timeout through the pool.

## Backups
- Check for `mysqldump`/`mysqlpump` schedules, binary log retention (`binlog_expire_logs_seconds` on 8.0), or managed snapshots. Only report absence if the repo owns the server.

## Common false positives
- `ENGINE=MyISAM` in legacy read-only lookup tables with a documented reason.
- Test fixtures using `root` in local compose files.
- `SQL_MODE` overrides in migration scripts that are explicitly documented.

## Verify against current docs
- Version-specific `CHECK` enforcement and `caching_sha2_password` behavior.
- MariaDB differences for JSON columns and authentication plugins.
