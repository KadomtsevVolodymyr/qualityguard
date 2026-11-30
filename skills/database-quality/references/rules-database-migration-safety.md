# database-migration-safety: rule instructions

Generated from the rule registry. Do not edit by hand.

## DB-MIG-001 Schema changes live in versioned migrations
high | conditional | fix risk moderate | autofix none | requires: schemaMigrations
Intent: Manual schema edits cause environment drift and unrepeatable deployments.
Checks:
  - Check all schema changes are expressed as ordered migration files in the repository.
Mode: ai-assisted. Look in: Migration folders: migrations/, db/migrate, alembic/versions, flyway sql folders, prisma/migrations, supabase/migrations, knex migrations, liquibase changelogs, EF Core Migrations | Schema drift signals: manual ALTER statements in README or scripts, schema dumps not generated from migrations, seed scripts that create tables
FAIL when:
  - Tables created only by a SQL file run manually with no migration entry
  - Application startup runs CREATE TABLE IF NOT EXISTS for production tables
  - Migration files missing for columns present in the models
PASS/ACCEPT when:
  - All schema changes exist as ordered migrations and a fresh build from migrations succeeds
  - Declarative schema tool (Prisma, Atlas, Terraform db provider) that generates the migration
  - Local throwaway database created manually for experiments
Exceptions:
  - Local throwaway databases.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-001`

## DB-MIG-002 Expand and contract for breaking schema changes
high | conditional | fix risk high | autofix none | requires: schemaMigrations
Intent: Renaming or dropping columns in one step breaks old app versions during rolling deploys.
Checks:
  - Check column renames, type changes and drops are split across releases.
Mode: ai-assisted. Look in: Destructive or renaming statements in migrations: DROP COLUMN, RENAME COLUMN, RENAME TO, ALTER COLUMN ... TYPE, dropColumn, renameColumn, remove_column, rename_column, Prisma migration diffs with drops | Released code references: git history of the migrated columns, model fields read by the currently released app
FAIL when:
  - RENAME COLUMN in one migration while the released app still queries the old name
  - DROP COLUMN in the same release that removes its last reader
PASS/ACCEPT when:
  - Renames and drops are split across releases with expand before contract
  - Old and new app versions both run against the intermediate schema
  - Column never read or written by any released code (verify via git history and release tags)
  - Single-instance deployment with documented acceptance of downtime
Exceptions:
  - Single-instance deployments with accepted downtime.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-002`

## DB-MIG-003 Destructive migrations require backup and approval
critical | conditional | fix risk high | autofix none | requires: schemaMigrations
Intent: DROP, TRUNCATE and lossy conversions cannot be undone from a code revert.
Checks:
  - Find migrations that drop tables, columns or data and check a verified backup and explicit sign-off exist.
Mode: ai-assisted. Look in: Destructive SQL in migrations: DROP TABLE, DROP COLUMN, TRUNCATE, DELETE FROM without WHERE, lossy ALTER ... TYPE, dropTable, drop_table, remove_column, db.collection.drop, $unset over many documents | Approval and backup evidence: migration PR templates, runbook references, backup notes in migration comments, CODEOWNERS on migrations folder
FAIL when:
  - DROP TABLE or TRUNCATE in a migration with no backup or approval reference
  - Lossy type change (text to integer) on production data with no conversion or backup note
PASS/ACCEPT when:
  - Every destructive migration references a backup and an explicit sign-off
  - No irreversible change ships without approval
  - Drop of an object introduced in the same unreleased batch
  - Drop of a table documented as empty and unused with a query result recorded
  - Destructive change gated by a documented approval and backup step
Human evidence needed: Approval record (PR approval or ticket) and proof of a verified backup or snapshot taken before each destructive migration was applied to production.
Exceptions:
  - Dropping objects created in the same unreleased migration batch.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-003`

## DB-MIG-004 Lock-safe ALTER statements on large tables
high | conditional | fix risk high | autofix none | requires: schemaMigrations
Intent: Table-rewriting ALTERs hold locks that stall production traffic.
Checks:
  - Check large-table migrations avoid full rewrites, set lock timeouts and add constraints as NOT VALID then validate.
Mode: ai-assisted. Look in: ALTER statements in migrations: ALTER TABLE ... ADD COLUMN ... DEFAULT, ALTER COLUMN ... TYPE, ADD CONSTRAINT, SET NOT NULL, ADD FOREIGN KEY, CHANGE COLUMN (MySQL), addColumn, changeColumn, add_foreign_key | Lock settings: lock_timeout, SET lock_timeout, statement_timeout, NOT VALID, VALIDATE CONSTRAINT, pt-online-schema-change, gh-ost
FAIL when:
  - ALTER COLUMN TYPE on a large table with no lock timeout
  - Adding a foreign key or NOT NULL constraint on a large table without NOT VALID
PASS/ACCEPT when:
  - Large-table migrations set lock timeouts and avoid rewrites and blocking validations
  - ADD CONSTRAINT ... NOT VALID followed by VALIDATE CONSTRAINT
  - Online schema change tool used for the migration
  - Migration on a small or empty table
Exceptions:
  - Small tables.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-004`

## DB-MIG-005 Migration rollback or forward-fix plan
medium | conditional | fix risk moderate | autofix none | requires: schemaMigrations
Intent: Failed deployments need a known path back or forward.
Checks:
  - Check each risky migration has a down script or documented forward-fix and a tested backup.
Mode: ai-assisted. Look in: Down or rollback files: *.down.sql, down() methods, reversible migrations, rollback scripts in migrations folder | Runbooks: rollback, forward-fix, recovery notes, migration policy docs in docs/ or CONTRIBUTING
FAIL when:
  - Risky migration with no down file and no forward-fix note
  - No recovery steps documented for a release that changes schema destructively
PASS/ACCEPT when:
  - Each risky migration has a down step or a written forward-fix before release
  - Reversible migration with a tested down step
  - Documented forward-fix procedure for forward-only policy
  - Additive nullable column with no rollback need
Exceptions:
  - Additive nullable columns.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-005`

## DB-MIG-006 Batched backfills
medium | conditional | fix risk moderate | autofix none | requires: schemaMigrations
Intent: A single huge UPDATE locks rows, bloats the log and may time out.
Checks:
  - Check data backfills run in bounded batches, outside the schema transaction, and are resumable.
Mode: ai-assisted. Look in: Data migrations: UPDATE statements inside migration files, data backfill scripts, updateMany in migrations, db.collection.updateMany in migration scripts, Python or Ruby loops that save all records in migrations | Batch markers: LIMIT in update loops, batch_size, chunk, keyset iteration, WHERE id > last_id patterns
FAIL when:
  - UPDATE table SET col = ... with no WHERE batching inside a schema migration transaction
  - Backfill loads all rows into memory and saves them in one loop with no checkpoint
PASS/ACCEPT when:
  - Backfill uses bounded batches, runs outside the schema transaction and can resume
  - Backfill run as a throttled background job with progress tracking
  - Backfill on tables documented as a few thousand rows
Exceptions:
  - Tables of a few thousand rows.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-006`

## DB-MIG-007 Applied migrations are immutable
medium | conditional | fix risk low | autofix none | requires: schemaMigrations
Intent: Editing a migration after it ran elsewhere produces diverging schemas and checksum failures.
Checks:
  - Check history for modified already-released migration files.
Mode: ai-assisted. Look in: Migration history: git log -- migrations/ or the equivalent folder, git diff between release tags for migration files | Checksum or tool state: schema_migrations table references, Flyway checksums, Alembic revision IDs, Prisma migration_lock.toml
FAIL when:
  - Existing released migration file edited to change its SQL
  - Migration renamed or reordered after it has run
PASS/ACCEPT when:
  - Released migrations are unchanged and fixes arrive as new migration files
  - Unmerged feature-branch migration still being edited
  - Whitespace or comment-only edit with the diff showing no SQL change
  - Fix added as a new migration file
Exceptions:
  - Unmerged feature-branch migrations.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MIG-007`

## TST-MIG-001 Migrations tested on realistic data
high | recommendation | fix risk moderate | autofix none | requires: schemaMigrations
Intent: Migrations that pass on empty schemas can fail or lock on production-sized data.
Checks:
  - Check migrations run in CI against a schema snapshot and are rehearsed on representative data for risky changes.
Mode: ai-assisted. Look in: migration files: migrations/, db/migrate, alembic/versions, flyway V*.sql, prisma/migrations | risky statements: ALTER TABLE ... TYPE, CREATE INDEX without CONCURRENTLY, ADD COLUMN ... NOT NULL, DROP COLUMN, table rewrites | CI steps that run migrations against a database service container | rehearsal or timing notes in migration docs
FAIL when:
  - A risky migration has no test and no rehearsal record
  - CI never applies migrations to a database
PASS/ACCEPT when:
  - CI applies migrations to a real engine, and risky migrations have a rehearsal result with timing
  - Additive trivial migrations (per exceptions)
  - Provider branch-database preview used for the rehearsal
Human evidence needed: Rehearsal timing log for risky migrations on representative or production-sized data, when kept outside the repository.
Exceptions:
  - Additive trivial migrations.
Full procedure and acceptance criteria: `qualityguard rules explain TST-MIG-001`

## REL-RBK-002 Previous app version works with new schema
high | conditional | fix risk high | autofix none | requires: schemaMigrations
Intent: Rolling back code is impossible if the new schema breaks the old version.
Checks:
  - Check migrations in a release are compatible with the immediately preceding application version.
Mode: ai-assisted. Look in: migration directories: migrations/, db/migrate, alembic/versions, flyway V*.sql, prisma/migrations, schema.prisma | destructive SQL in migrations: DROP COLUMN, DROP TABLE, RENAME COLUMN, RENAME TO, ALTER COLUMN TYPE | NOT NULL added without DEFAULT in migration files | release tags or commit range used to diff migrations against the previous release
FAIL when:
  - Migration drops or renames a column that the previous app version reads in the same release
  - NOT NULL column is added without default in a single release
PASS/ACCEPT when:
  - Migrations are additive or split across releases so the previous version runs against the migrated schema
  - Additive-only migrations such as new nullable columns or new tables
  - Releases with announced downtime and a tested restore (per exceptions)
Exceptions:
  - Releases with announced downtime and tested restore.
Full procedure and acceptance criteria: `qualityguard rules explain REL-RBK-002`

## DB-IDX-003 Online index creation on large tables
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase, schemaMigrations
Intent: Blocking index builds lock writes on busy tables.
Checks:
  - Check migrations use CREATE INDEX CONCURRENTLY or an online DDL algorithm for large tables.
Mode: ai-assisted. Look in: Migration files: migrations/**, db/migrate, alembic versions, Flyway V*.sql, prisma/migrations, with CREATE INDEX or ADD INDEX or add_index statements | Index keywords: CONCURRENTLY, ALGORITHM=INPLACE, ALGORITHM=INSTANT, LOCK=NONE, pt-online-schema-change, gh-ost references
FAIL when:
  - Plain CREATE INDEX on a large, busy PostgreSQL table in a transactional migration
  - ADD INDEX on a large MySQL table without an online algorithm
PASS/ACCEPT when:
  - Index migrations use concurrent or online builds on large tables
  - CREATE INDEX CONCURRENTLY in a non-transactional migration
  - Online DDL algorithm stated in MySQL migration
  - Migration on an empty or small table
  - Index creation run in a documented maintenance window
Exceptions:
  - Empty or very small tables.
Full procedure and acceptance criteria: `qualityguard rules explain DB-IDX-003`
