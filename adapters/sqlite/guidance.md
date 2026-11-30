# SQLite guidance for QualityGuard

Verify identifiers and PRAGMA defaults against current SQLite docs before reporting.

## Where the code lives
- Database files: `*.db`, `*.sqlite`, `*.sqlite3`, often under `data/`, `var/`, app support directories, or test fixtures.
- Open calls: `new Database(` (better-sqlite3), `sqlite3.Database(`, `sqlite3.connect(`, `sql.Open("sqlite3"`, `Room` (Android), `GRDB` (iOS), `sqflite` (Flutter).
- Migrations: `migrations/`, `db/migrate/`, Room migrations, GRDB `DatabaseMigrator`, Alembic for SQLite.
- Connection setup: a single module that runs PRAGMAs; grep for `PRAGMA`.

## Request validation
- Bind parameters: `?` or `:name` with `better-sqlite3` `prepare().run/get/all`, `?` with Python `sqlite3`, `?` with `database/sql`. Flag string concatenation into SQL text, including `ORDER BY` and table names (allowlist).
- Use `STRICT` tables (3.37+) or `CHECK` constraints for types and ranges. Without `STRICT`, SQLite stores any type in any column unless declared otherwise.
- `NOT NULL`, `UNIQUE`, and `REFERENCES` constraints are validation at storage level.

## Auth and access
- SQLite has no users or roles. Access control is the file system: file permissions (0600), app sandbox, and encryption at rest.
- Encryption at rest: SQLCipher (`PRAGMA key`), or platform encryption (iOS Data Protection, Android file-based encryption). An unencrypted DB holding personal data or tokens is a finding in mobile apps.
- Do not store plaintext credentials or tokens in SQLite tables; use Keychain or Keystore.
- Valid equivalents: server-side SQLite used only by a single trusted process, with the file not exposed over HTTP or a volume shared with untrusted code.

## Error handling
- Errors: `SQLITE_BUSY` (database locked), `SQLITE_CONSTRAINT` (with extended codes such as `SQLITE_CONSTRAINT_UNIQUE`), `SQLITE_FULL`, `SQLITE_CORRUPT`.
- Retry `SQLITE_BUSY` only with a bounded backoff, or rely on `busy_timeout`.
- Do not surface raw SQL errors to users.

## Connection PRAGMAs (check every connection)
- `PRAGMA foreign_keys = ON`: off by default per connection; a missing PRAGMA means foreign keys are not enforced. Flag it.
- `PRAGMA journal_mode = WAL` for concurrent readers in server or desktop apps.
- `PRAGMA busy_timeout = <ms>` (or driver `timeout`); without it, concurrent writers fail immediately.
- `PRAGMA synchronous = NORMAL` with WAL is a common tradeoff; `OFF` risks corruption on power loss.

## Transactions
- Wrap multi-statement writes in `BEGIN IMMEDIATE` to take the write lock upfront; `BEGIN DEFERRED` can fail with `SQLITE_BUSY` when upgrading from read to write.
- better-sqlite3: `db.transaction(fn)` is synchronous; async work inside is not awaited and breaks atomicity.
- Use one writer connection; many connections writing concurrently cause busy errors.

## Migrations
- Track schema version with `PRAGMA user_version` or a migrations table. Verify migrations are idempotent and run once at startup, not per connection.
- `ALTER TABLE` supports limited changes (rename, add column). Dropping or changing columns requires the table-rebuild pattern inside a transaction with foreign keys off.

## Pooling
- SQLite does not need a network pool. Multiple connections are fine for WAL readers; a pool of writers is a finding.

## Backups and durability
- Use `VACUUM INTO` or the online backup API (`backup()` in better-sqlite3, `sqlite3_backup_*`) instead of copying an open file.
- Check for backup and restore for any data the app treats as durable.

## Mobile and desktop specifics
- Android Room: schema export enabled, migrations declared, `fallbackToDestructiveMigration` is a finding for user data.
- iOS GRDB: `DatabaseMigrator` with registered migrations; avoid `eraseDatabaseOnSchemaChange = true` in release builds.

## Logging
- Do not log full rows containing personal data; log counts and error codes.

## Common false positives
- In-memory databases (`:memory:`) in tests.
- Fixture `.db` files committed for tests with no sensitive data.
- Foreign key PRAGMA set once in a wrapper that is used for all connections.

## Verify against current docs
- Default PRAGMA values for the bundled SQLite version in each driver.
- Whether a given driver applies `foreign_keys` by default.
