# database-schema-integrity: rule instructions

Generated from the rule registry. Do not edit by hand.

## DB-CON-001 Constraints enforce core invariants
high | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Application checks alone cannot prevent duplicates or nulls under concurrency.
Checks:
  - Check required columns are NOT NULL and natural unique keys have UNIQUE constraints.
Mode: ai-assisted. Look in: Schema files: migrations/**, db/migrate, prisma/schema.prisma, *.sql, schema.rb, Alembic versions, Flyway V*__.sql, Entity definitions with @Column(nullable), TypeORM @Unique, Sequelize allowNull and unique | Constraint DDL: NOT NULL, UNIQUE, CREATE UNIQUE INDEX, PRIMARY KEY, CHECK
FAIL when:
  - Email column marked required in the model but nullable and without a unique index in the migration
  - Natural key checked with SELECT before INSERT and no unique index
  - Required business column nullable in DDL
PASS/ACCEPT when:
  - Required columns are NOT NULL in DDL and natural keys have unique constraints or unique indexes
  - Unique index created in a migration instead of a UNIQUE constraint
  - Staging tables for raw imports with the constraint enforced at promotion
  - Composite unique key covering the natural key
Exceptions:
  - Staging tables for raw imports.
Full procedure and acceptance criteria: `qualityguard rules explain DB-CON-001`

## DB-CON-002 Foreign keys for relational references
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Missing foreign keys allow orphaned rows and silent referential corruption.
Checks:
  - Check parent-child columns declare foreign keys with deliberate ON DELETE behavior.
Mode: ai-assisted. Look in: Foreign keys in DDL: REFERENCES, FOREIGN KEY, foreignKey, @ForeignKey, ForeignKeyField, belongs_to, references() in migrations, Prisma @relation | Reference-like columns: *_id, *Id, *_uuid columns without a REFERENCES clause; ON DELETE and ON UPDATE clauses
FAIL when:
  - order_items.order_id column with no REFERENCES constraint and no documented reason
  - FK declared without ON DELETE behavior where deletion semantics matter (defaults to NO ACTION silently)
PASS/ACCEPT when:
  - Each in-database reference has a FOREIGN KEY with explicit ON DELETE behavior
  - Cross-service references are documented as soft references and checked in code
  - Documented soft reference to another service or shard
  - Foreign key defined by the ORM and emitted in migrations
  - Lookup table reference via FK
Exceptions:
  - Cross-service references or sharded tables where FKs are impossible and checked in code.
Full procedure and acceptance criteria: `qualityguard rules explain DB-CON-002`

## DB-CON-003 CHECK constraints or enums for closed value sets
medium | recommendation | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Status and type columns without constraints accept typos and invalid states.
Checks:
  - Check columns with closed value sets use enum types or CHECK constraints.
Mode: ai-assisted. Look in: Status or type columns: status, state, type, kind, role, currency, plan, *_status in migrations and models | Constraint syntax: CHECK (, CREATE TYPE ... AS ENUM, enum() in MySQL, ENUM columns, lookup table references
FAIL when:
  - status VARCHAR column with no CHECK or enum and free values written by application code
PASS/ACCEPT when:
  - Closed value sets are enforced by enum types, CHECK constraints or lookup foreign keys
  - PostgreSQL enum type or MySQL ENUM
  - CHECK constraint listing allowed values
  - Lookup table with foreign key
Exceptions:
  - Values managed by a lookup table with foreign key.
Full procedure and acceptance criteria: `qualityguard rules explain DB-CON-003`

## DB-CON-004 Exact numeric types for money
high | conditional | fix risk moderate | autofix none | requires: none | confirm: Project stores monetary amounts (prices, balances, payments, payouts, invoices) in a database
Intent: Floating point types introduce rounding errors in balances and totals.
Checks:
  - Check currency amounts use decimal or integer minor units with a currency code.
Mode: ai-assisted. Look in: Money columns and fields: price, amount, balance, total, cost, fee, *_cents, *_minor, currency, Decimal, BigDecimal, NUMERIC, DECIMAL, MONEY in migrations and models | Float types: FLOAT, DOUBLE, REAL, float, double, number in JS for money fields, Dart double, Kotlin Double, Swift Double used for amounts
FAIL when:
  - price DOUBLE PRECISION or FLOAT column used for charges
  - Sum of amounts computed in JavaScript Number with no decimal library
  - Money amount stored without a currency code
PASS/ACCEPT when:
  - Amounts are stored as DECIMAL or integer minor units with currency
  - Totals are computed with exact arithmetic
  - Integer minor units (amount_cents) with currency column
  - DECIMAL with fixed scale and currency column
  - Float values used only for display after an exact calculation
Exceptions:
  - Analytics estimates not used for accounting.
Full procedure and acceptance criteria: `qualityguard rules explain DB-CON-004`

## DB-IDX-001 Indexes on foreign keys and frequent filters
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Unindexed lookup columns cause full table scans that grow with data.
Checks:
  - Compare WHERE, JOIN and ORDER BY columns of hot queries with existing indexes.
Mode: ai-assisted. Look in: Index DDL: CREATE INDEX, CREATE UNIQUE INDEX, index: true, @Index, indexes: [ in models, Prisma @@index, Django db_index, Rails add_index | Query sites: WHERE, JOIN ... ON, ORDER BY clauses in raw SQL and query builder calls (where(, orderBy(, filter( in repositories)
FAIL when:
  - Foreign key column (order_id) used in a JOIN with no index
  - Hot list query filtering by status and user_id with no index covering those columns
PASS/ACCEPT when:
  - Foreign keys and hot filter, join and sort columns have covering indexes
  - Composite index with the filter column as leading column
  - Unique constraint that creates an index
  - Table that is documented as small and bounded
Exceptions:
  - Tiny tables that always fit in memory.
Full procedure and acceptance criteria: `qualityguard rules explain DB-IDX-001`

## DB-IDX-002 Redundant and unused indexes reviewed
low | optional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Extra indexes slow writes and use storage with no read benefit.
Checks:
  - Look for duplicate prefix indexes and indexes with zero scans in statistics.
Mode: ai-assisted. Look in: Index definitions across migrations: CREATE INDEX statements and ORM index declarations per table | Usage evidence: pg_stat_user_indexes or performance_schema exports in the repo, index usage notes in docs, slow query configs
FAIL when:
  - Index on (user_id) alongside index on (user_id, created_at) with no query using the single-column form
  - Index documented as unused in statistics with no referencing query
PASS/ACCEPT when:
  - Each index maps to a documented query path and no redundant prefix index exists
  - Index serving a documented query path
  - Index backing a unique or foreign key constraint
  - Statistics recently reset so zero scans are not conclusive
Exceptions:
  - Indexes backing constraints or rare critical reports.
Full procedure and acceptance criteria: `qualityguard rules explain DB-IDX-002`

## DB-IDX-004 MongoDB compound indexes match query shape
medium | recommendation | fix risk moderate | autofix none | requires: nosqlDatabase | confirm: Database is MongoDB
Intent: Single-field indexes and wrong field order force in-memory sorts and scans.
Checks:
  - Check frequent queries have compound indexes ordered by equality, sort then range.
Mode: ai-assisted. Look in: Index creation: createIndex, createIndexes, ensureIndex, create_index, IndexModel, @Indexed, @CompoundIndex, Mongoose schema.index(, Morphia @Indexes, Atlas index definitions in repo | Queries: find(, aggregate(, $match, $sort, sort( calls with field combinations
FAIL when:
  - find({ userId, status }).sort({ createdAt: -1 }) with only a single-field index on userId
  - Aggregation $sort after a $match with no supporting index
PASS/ACCEPT when:
  - Frequent queries have compound indexes in equality, sort, range order and explain shows index scans
  - Compound index matching equality, sort, range order
  - Small collections documented as small
  - Index recommendation applied through Atlas advisor with the index also recorded in repo
Exceptions:
  - Small collections.
Full procedure and acceptance criteria: `qualityguard rules explain DB-IDX-004`

## DB-IDX-005 Firestore composite indexes are versioned
medium | conditional | fix risk low | autofix none | requires: nosqlDatabase
Intent: Queries needing composite indexes fail at runtime if the index is missing in an environment.
Checks:
  - Check firestore.indexes.json is committed and covers every multi-field query.
Mode: ai-assisted. Look in: Index config: firestore.indexes.json, firebase.json firestore indexes section, index definitions in Terraform google_firestore_index | Multi-field queries: .where( chained with .orderBy( on different fields, range filter plus equality on another field in Firestore queries
FAIL when:
  - Query with where(a) and orderBy(b) with no composite index entry in firestore.indexes.json
  - firestore.indexes.json absent while the app runs multi-field queries
PASS/ACCEPT when:
  - Every multi-field query has a matching composite index in a committed definition deployed with the app
  - Single-field queries that Firestore indexes automatically
  - Composite index defined in Terraform infrastructure code
  - Indexes managed by another committed infrastructure definition
Exceptions:
  - Single-field queries.
Full procedure and acceptance criteria: `qualityguard rules explain DB-IDX-005`

## DB-SQL-001 SQLite WAL mode and busy timeout
medium | conditional | fix risk low | autofix none | requires: sqlDatabase | confirm: Project uses SQLite
Intent: Default journal mode and zero busy timeout cause lock errors under concurrent access.
Checks:
  - Check connections enable WAL where appropriate and set a busy timeout.
Mode: ai-assisted. Look in: SQLite connection setup: sqlite3.connect, new Database(, sqflite openDatabase, Room, GRDB, Core Data sqlite store, better-sqlite3, rusqlite, sql.Open("sqlite3"), SQLite URL with mode=, PRAGMA journal_mode, busy_timeout | Pragma calls: PRAGMA journal_mode=WAL, PRAGMA busy_timeout, setBusyTimeout, timeout= parameter on connect
FAIL when:
  - Connection opened with default journal mode and no busy timeout while background and UI threads write
  - SQLITE_BUSY or 'database is locked' errors handled by retry-free code
PASS/ACCEPT when:
  - Connections enable WAL where concurrency exists and set a busy timeout
  - Library that enables WAL and busy timeout by default and is not overridden
  - Single-connection read-only database
Exceptions:
  - Single-connection read-only usage.
Full procedure and acceptance criteria: `qualityguard rules explain DB-SQL-001`

## DB-SQL-002 SQLite foreign key enforcement enabled
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase | confirm: Project uses SQLite
Intent: SQLite ignores foreign keys unless PRAGMA foreign_keys is on for each connection.
Checks:
  - Check the pragma is set on every opened connection.
Mode: ai-assisted. Look in: Pragma: PRAGMA foreign_keys = ON, PRAGMA foreign_keys=1, setForeignKeyConstraintsEnabled, foreign_keys=ON in connection string, onConfigure hooks, ORM sqlite options that enable FKs on connect | Schema foreign keys: REFERENCES clauses in SQLite CREATE TABLE, ForeignKey definitions in ORM models
FAIL when:
  - REFERENCES clauses present while the connection never sets PRAGMA foreign_keys = ON
  - Pragma set on one pooled connection only
PASS/ACCEPT when:
  - foreign_keys is enabled on every opened connection and violations raise errors
  - ORM that enables foreign_keys on each connect
  - Schema with no foreign keys
Exceptions:
  - Schemas with no foreign keys.
Full procedure and acceptance criteria: `qualityguard rules explain DB-SQL-002`

## DB-MYS-001 MySQL utf8mb4 and strict SQL mode
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase | confirm: Database is MySQL or MariaDB
Intent: Legacy utf8 truncates four-byte characters and non-strict mode silently coerces bad data.
Checks:
  - Check charset is utf8mb4 and sql_mode includes strict modes.
Mode: ai-assisted. Look in: Charset in DDL: CHARACTER SET utf8, utf8mb3, utf8mb4, DEFAULT CHARSET, COLLATE in migrations and schema dumps | Session settings: sql_mode, SET SESSION sql_mode, STRICT_TRANS_TABLES, NO_ENGINE_SUBSTITUTION in config files, connection options (charset, sql_mode) in driver config
FAIL when:
  - CREATE TABLE with DEFAULT CHARSET=utf8
  - sql_mode empty or without STRICT_TRANS_TABLES in configuration
PASS/ACCEPT when:
  - Charset is utf8mb4 and strict SQL mode is set for the application connection
  - Managed defaults in infrastructure code that set utf8mb4 and strict modes
  - Binary-only columns (BLOB, VARBINARY) with no text
Exceptions:
  - Binary-only columns.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MYS-001`

## DB-MNG-001 MongoDB schema validation on critical collections
medium | recommendation | fix risk moderate | autofix none | requires: nosqlDatabase | confirm: Database is MongoDB
Intent: Schemaless collections drift and accept malformed documents.
Checks:
  - Check critical collections define JSON schema validators or strict application models.
Mode: ai-assisted. Look in: Validators: $jsonSchema, collMod validator, createCollection with validator option, validationLevel, validationAction | Strict models: Mongoose schema definitions with required and enum, Pydantic or Spring Data models used at every write, ODM validation annotations
FAIL when:
  - Critical collection with no validator and writes through raw insertOne with arbitrary objects
  - Mongoose schema with strict: false on a critical collection
PASS/ACCEPT when:
  - Critical collections reject malformed documents at write via validator or strict model
  - $jsonSchema validator applied via collMod or createCollection
  - Strict ODM model used by all writers
  - Logging or event collections with flexible payloads
Exceptions:
  - Logging or event collections with flexible payloads.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MNG-001`

## DB-MNG-002 Avoid unbounded array growth in documents
medium | conditional | fix risk moderate | autofix none | requires: nosqlDatabase | confirm: Database is MongoDB
Intent: Ever-growing embedded arrays hit the document size limit and degrade updates.
Checks:
  - Check arrays that grow with user activity use bucketing or separate collections.
Mode: ai-assisted. Look in: Array fields in schemas: arrays of subdocuments or ids on user or entity documents, $push calls, push( in updates, arrayUnion in Firestore | Caps: $slice, $push with $each and $slice, bucket pattern collections, separate collections for events or comments
FAIL when:
  - $push of activity events onto a single user document with no cap
  - Comments array embedded in the post document with no limit
PASS/ACCEPT when:
  - Growing arrays are capped, bucketed or moved to separate collections
  - $push with $slice to cap length
  - Bucket pattern with fixed number of items per document
  - Array with a hard small maximum enforced at write
Exceptions:
  - Arrays with a hard small maximum.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MNG-002`

## DB-MNG-003 Write concern fits durability needs
high | conditional | fix risk moderate | autofix none | requires: nosqlDatabase | confirm: Database is MongoDB
Intent: Acknowledgement level w:1 or unacknowledged writes can lose data on failover.
Checks:
  - Check critical writes use majority write concern and suitable read concern.
Mode: ai-assisted. Look in: Write concern settings: w: 1, w: 'majority', writeConcern, WriteConcern.MAJORITY, w=majority in URI, unacknowledged writes (w: 0), insertOne with options, Mongoose writeConcern | Connection strings and driver config: replicaSet=, w=, readConcern=, retryWrites
FAIL when:
  - Payment insert with w: 0 or w: 1 and no global majority
  - Unacknowledged write used for orders
PASS/ACCEPT when:
  - Critical writes are acknowledged by a majority of replicas
  - Majority write concern set in the connection string
  - Disposable metrics written with lower acknowledgement by design
Exceptions:
  - Disposable metrics.
Full procedure and acceptance criteria: `qualityguard rules explain DB-MNG-003`

## DB-BKP-001 Backups exist and restores are tested
high | conditional | fix risk high | autofix none | requires: none | confirm: Project stores production data in a database the business depends on (not only rebuildable caches)
Intent: An untested backup is not a recovery plan.
Checks:
  - Check backup schedule, retention and a documented restore test date.
Mode: ai-assisted. Look in: Backup config in repo: pg_dump or mysqldump scripts, backup cron jobs, wal-g, pgBackRest, Barman, mongodump, Terraform backup_retention_period, RDS/Cloud SQL backup settings, firestore export schedules | Runbooks and docs: docs/**, runbook, disaster-recovery, restore, backup mentions in README or ops folders
FAIL when:
  - Production database with no backup configuration in the repo and no documented backup process
  - Backups configured but no restore procedure or restore test record anywhere
PASS/ACCEPT when:
  - Backup schedule and retention are defined in code or docs
  - A dated restore test into a clean environment is documented
  - Managed database with automated backups configured in infrastructure code and a restore drill record
  - Pure cache or rebuildable data with documented exclusion
Human evidence needed: Provider backup console or CLI output showing enabled automated backups and retention, plus the date and result of the last restore test into a clean environment.
Exceptions:
  - Pure caches that can be rebuilt.
Full procedure and acceptance criteria: `qualityguard rules explain DB-BKP-001`

## DLC-SFT-001 Soft-deleted records are excluded from reads and uniqueness rules
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Soft-deleted rows that remain in queries or unique indexes show deleted data or block re-creating a record with the same key.
Checks:
  - Find soft delete columns or flags such as deleted_at, is_deleted, archived, status = deleted
  - Check list, search, detail and export queries filter them out
  - Check unique constraints include the deleted flag or are partial so a deleted key can be reused
Mode: ai-assisted. Look in: "**/*.{sql,prisma,ts,js,py,rb,php,go,dart,kt,swift}" | Identifiers: deleted_at, deletedAt, is_deleted, isDeleted, archived_at, soft_delete, paranoid, SoftDeletes, @SQLDelete, UNIQUE
FAIL when:
  - Customer search returns deleted accounts and the detail page still shows their data
  - Unique email index includes deleted rows, so the user cannot sign up again with an email whose account was deleted
PASS/ACCEPT when:
  - Soft-deleted rows are hidden from reads and do not block re-use of a unique key
  - Default scope applied in the repository
  - Partial unique index excluding deleted rows
Exceptions:
  - Audit tables where soft-deleted rows are intentionally retained and read only by admin tooling
Full procedure and acceptance criteria: `qualityguard rules explain DLC-SFT-001`
