# Database and migration tests

Database tests check queries, constraints, transactions and migrations against a real engine. Mocks of the data layer rarely catch these defects. Use this reference for repository tests, migration tests and row-level security tests.

## Detect
- Node: Prisma, TypeORM, Knex, Sequelize tests; `testcontainers` Postgres, `pg-mem` (in-memory, note its limits).
- Python: SQLAlchemy, Django `TestCase` and migrations, Alembic `upgrade`/`downgrade` tests, `pytest-postgresql`.
- Go: `database/sql` tests, `testcontainers-go`, `sqlmock` (mock-only, check for real engine tests too).
- Dart and Flutter: `sqflite` or `drift` tests with `NativeDatabase.memory()`, Hive boxes in tests.
- Swift and Kotlin: Core Data in-memory stores, Room `inMemoryDatabaseBuilder`, SwiftData in-memory containers.
- Rules engines: Firebase security rules tests with the emulator, Supabase RLS tests with `pgtap` or SQL test files.

## Check
- Each write path is verified by reading back the record from the real engine (TQA-MUT-004).
- Constraints (unique, foreign key, not-null, check) have tests that try to violate them (TST-INT-001).
- Transactions are tested for rollback on failure.
- Migrations run on a non-empty dataset, not only an empty schema (TST-MIG-001).
- Cross-tenant and row-level access is denied in tests (TQA-COV-008).
- Tests use an isolated database per run or per test, not a shared staging database (TST-ISO-002).
- Repository tests do not mock the query builder in a way that hides SQL errors (TQA-MCK-001).

## Valid equivalents
- In-memory engines for fast unit tests, provided at least one suite runs against the production engine type.
- `sqlmock` tests that assert the exact SQL and parameters, when the query itself is the unit.
- Migration tests that check the final schema and a sample of migrated rows, instead of replaying every step.
- Emulator-based security rule tests with a documented rule version.

## Typical findings
- Repository test mocks `db.query` and asserts it was called, never reads the row (TQA-ASR-004).
- Unique constraint exists in the migration with no test that inserts a duplicate.
- Migration test creates a table and drops it; no test covers existing rows.
- Tests run against a shared `DATABASE_URL` that other suites also write to.
- SQLite in-memory tests used for a Postgres-only query with JSON operators (engine mismatch).

## Mutation hints
- Remove a `WHERE tenant_id = ...` filter or a `save()` call. A surviving mutant that leaks or loses data is high severity (TQA-MUT-004, TQA-COV-008).

## False positives
- Pure data mappers with no SQL.
- Read-only reporting queries whose result is asserted by a view or snapshot test.
- Engine-specific features deliberately not tested on other engines, when the product uses one engine only.

## Runner notes
- Testcontainers: reuse containers across the suite, but reset data per test, or the isolation rule fails.
- Django: `TransactionTestCase` is needed to test commit behavior; `TestCase` rolls back and hides it.
- Prisma and Knex: check that test databases are created from migrations, not from a stale dump.
- Firebase emulator: confirm the rules file under test is the one deployed.

## Evidence to cite
- Test file and line, repository or migration file and line, and the constraint, filter or read-back that is untested.
