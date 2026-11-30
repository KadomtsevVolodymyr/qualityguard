# database-query-and-pooling: rule instructions

Generated from the rule registry. Do not edit by hand.

## DB-QRY-001 No N+1 query patterns
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Project loads related records from a database (SQL, MongoDB or Firestore) in code that runs once per list item
Intent: Querying per item in a loop multiplies latency with collection size.
Checks:
  - Find loops or serializers that execute a query per element and check eager loading or batching.
Mode: ai-assisted. Look in: Per-item queries in loops: for (...) { await db.query, forEach with await repository.find, map(async ... findOne, list.map(item => ...find), Python for loops calling Model.objects.get or session.query inside, Ruby each with find, Kotlin map with dao calls | Lazy relation access in serializers or templates: ORM relations accessed inside list rendering without include, select_related, prefetch_related, eager, joinedload, with(), includes()
FAIL when:
  - Loop over orders with await db.query('SELECT ... WHERE user_id = ?') for each order
  - Serializer accesses item.author.name where author is lazy and not preloaded
PASS/ACCEPT when:
  - Query count for a list endpoint does not grow with the number of items
  - Eager loading (include, select_related, joinedload, with) before iteration
  - Single IN query keyed by collected ids
  - Per-item call served from a request-scoped cache
Exceptions:
  - Lists capped at a tiny size.
Full procedure and acceptance criteria: `qualityguard rules explain DB-QRY-001`

## DB-QRY-002 Select only needed columns
low | recommendation | fix risk low | autofix none | requires: sqlDatabase
Intent: SELECT star pulls large columns and breaks when schema changes.
Checks:
  - Check hot paths avoid SELECT * and fetching large blobs unnecessarily.
Mode: ai-assisted. Look in: SELECT star patterns: SELECT *, select('*'), findAll without projection, Model.objects.all() serialized wholesale, ORM default select without select_fields, Room @Query('SELECT *') | Large columns: blob, bytea, text payloads, JSON columns, base64 image columns read in list queries
FAIL when:
  - GET /users list runs SELECT * on a table with a large bio or avatar blob column that the response omits
  - Hot path reads a large JSON column but returns only one key
PASS/ACCEPT when:
  - Hot-path queries list only the columns they use and skip large blobs
  - Explicit column list on hot queries
  - ORM projection or DTO query that selects only needed fields
  - SELECT * in admin or one-off scripts
Exceptions:
  - Admin tooling and ad hoc scripts.
Full procedure and acceptance criteria: `qualityguard rules explain DB-QRY-002`

## DB-QRY-003 Parameterised queries only
critical | conditional | fix risk low | autofix none | requires: none | confirm: Project runs SQL or MongoDB queries built partly from values that come from users or external systems
Intent: String-built queries allow injection and break query plan caching.
Checks:
  - Search for string concatenation or interpolation in SQL and Mongo filters using external values.
Mode: ai-assisted. Look in: String-built SQL: template literals containing SELECT, INSERT, UPDATE, DELETE, WHERE; f-strings or % formatting with SELECT/WHERE; .format( on SQL; string concatenation with + near WHERE; raw( or query( calls with interpolated values in Django, execute(f"..."), db.Exec(fmt.Sprintf, Java createQuery with concatenation | Mongo filters from input: find(req.body), $where with string input, JSON parsed from request directly into filter objects, operator injection ($ne, $gt) from query parameters
FAIL when:
  - db.query(`SELECT * FROM users WHERE email = '${email}'`)
  - cursor.execute(f"DELETE FROM t WHERE id = {id}")
  - Mongo find built from raw request JSON, allowing operator injection
PASS/ACCEPT when:
  - Every external value reaches the query via bind parameters or typed builders
  - Bind parameters (?, $1, :name, %s with params tuple)
  - Typed query builder (knex, Prisma, SQLAlchemy Core, jOOQ) with values bound
  - Identifiers (table or column names) chosen from a fixed allowlist
Exceptions:
  - Identifiers chosen from a fixed allowlist.
Full procedure and acceptance criteria: `qualityguard rules explain DB-QRY-003`

## DB-QRY-004 Bounded result sets
medium | conditional | fix risk low | autofix none | requires: none | confirm: Project runs queries on tables or collections that grow over time and are read in request handlers
Intent: Queries without LIMIT return ever larger results as data grows.
Checks:
  - Check queries on growing tables use LIMIT or cursors.
Mode: ai-assisted. Look in: Unbounded reads: SELECT without LIMIT, findAll(), .all(), .find({}) without limit, collection.find() without limit(), Firestore get() without limit(), toArray() without limit, objects.all() in views | Bounds: LIMIT, .limit(, .take(, paginate(, cursor iteration, batch iterators
FAIL when:
  - SELECT * FROM events WHERE user_id = ? with no LIMIT on a request path
  - Firestore collection get() with no limit on a user's growing history
PASS/ACCEPT when:
  - Request-path queries on growing tables always return a bounded row set
  - Query with LIMIT or take plus pagination
  - Cursor iteration in a batch job
  - Fixed-size configuration table
Exceptions:
  - Config tables with a fixed size.
Full procedure and acceptance criteria: `qualityguard rules explain DB-QRY-004`

## DB-POOL-001 Connection pool sized to database capacity
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Total pool size across instances can exceed database max connections and cause outages.
Checks:
  - Compare pool size times instance count with database connection limits.
Mode: ai-assisted. Look in: Pool config: max, poolSize, pool_size, max_overflow, maximumPoolSize, connectionLimit, pool: { max }, Pool({ max }), HikariCP maximumPoolSize, SQLAlchemy create_engine pool_size | Instance count: replicas or instances in Kubernetes Deployment, docker-compose scale, Procfile workers, autoscaling max, Cloud Run concurrency settings
FAIL when:
  - Pool max 50 per instance times 20 instances against a database limit of 100
  - Autoscaling max replicas times pool size exceeds the server connection limit
PASS/ACCEPT when:
  - Aggregate connections across all instances stay below the server limit with headroom
  - Connection proxy multiplexing sessions
  - Single-process development setup
  - Pool sizes documented against the server limit
Exceptions:
  - Single-process development setups.
Full procedure and acceptance criteria: `qualityguard rules explain DB-POOL-001`

## DB-POOL-002 Connections always released
high | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Leaked connections exhaust the pool and hang the service.
Checks:
  - Check acquire paths release in finally blocks or use managed scopes.
Mode: ai-assisted. Look in: Manual acquire calls: pool.connect(, getConnection(, acquire(, session = Session(, engine.connect(, conn = await, cursor opened outside with blocks | Release patterns: finally blocks with release() or close(), with statements, using, try-with-resources, defer conn.Close(), context managers, Depends(get_db) generators
FAIL when:
  - client = await pool.connect() with no release in a finally block
  - Early return or throw between acquire and release
PASS/ACCEPT when:
  - Every acquired connection is released on success and error paths
  - Connection acquired and released by a context manager or with block
  - Framework dependency that closes the session per request
  - Pool that is used only through query helpers that release automatically
Exceptions:
  - Frameworks that manage connection scope per request.
Full procedure and acceptance criteria: `qualityguard rules explain DB-POOL-002`

## DB-POOL-003 Pooling proxy for serverless runtimes
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase | confirm: Application code runs on serverless functions (AWS Lambda, Vercel, Cloud Functions, Cloud Run or similar) that open database connections
Intent: Each short-lived function instance opening direct connections overwhelms the database.
Checks:
  - Check serverless functions use a pooler, data API or a tiny per-instance pool.
Mode: ai-assisted. Look in: Serverless config: serverless.yml, vercel.json, netlify.toml, Lambda handler exports, functions/ folders, Cloud Functions index.js exports, app.yaml with serverless runtime | Connection setup at module scope in function code: new Pool( at top level, createConnection in handler, prisma client instantiation per invocation, RDS Proxy or PgBouncer endpoints in env config
FAIL when:
  - Each Lambda invocation creates a new pool of 10 direct connections to the database
  - Direct database host in a function with unbounded concurrency and no proxy
PASS/ACCEPT when:
  - Functions connect through a pooler or data API, or use a tiny per-instance pool
  - Database HTTP data API used from the function
  - RDS Proxy or PgBouncer endpoint in the connection string
  - Low-concurrency internal function with a documented small pool
Exceptions:
  - Low-concurrency internal functions.
Full procedure and acceptance criteria: `qualityguard rules explain DB-POOL-003`

## DB-TXN-001 Related writes share a transaction
high | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Multi-step writes without a transaction leave partial state on failure.
Checks:
  - Check dependent writes are committed atomically or compensated explicitly.
Mode: ai-assisted. Look in: Transaction primitives: BEGIN, COMMIT, transaction(, $transaction, db.transaction, withTransaction, @Transactional, session.start_transaction, with db.atomic, ActiveRecord transaction blocks, ORM unit-of-work | Multi-step writes: consecutive insert/update/delete calls in one function, saves on several models in one handler
FAIL when:
  - Insert order then insert payment as two separate calls with no transaction and no compensation
  - Second write fails and the first is never rolled back
PASS/ACCEPT when:
  - Dependent writes commit atomically or failures are compensated explicitly
  - Single atomic SQL statement or CTE performing all changes
  - Independent audit log inserts that may fail without corrupting state
  - Explicit saga or compensation for cross-service writes
Exceptions:
  - Independent audit log inserts.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TXN-001`

## DB-TXN-002 No network calls inside open transactions
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Waiting on remote services while holding locks causes contention and deadlocks.
Checks:
  - Check transaction scopes do not call HTTP APIs, queues or sleeps.
Mode: ai-assisted. Look in: Transaction scopes: transaction blocks, BEGIN/COMMIT regions, $transaction callbacks, withTransaction callbacks, @Transactional methods | Network and sleep calls: fetch, axios, http.request, requests., sendMessage, publish, queue.add, sleep, setTimeout, time.sleep inside those blocks
FAIL when:
  - HTTP call to a payment API inside a $transaction callback
  - Queue publish inside a transaction before commit
PASS/ACCEPT when:
  - Transaction scopes contain only database work and are short
  - Outbox record written in the transaction and published after commit
  - Same-database stored procedure
Exceptions:
  - Same-database stored procedures.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TXN-002`

## DB-TXN-003 Isolation level fits the invariant
high | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Default isolation permits lost updates and write skew for check-then-act logic.
Checks:
  - Review check-then-act flows for locking reads, serializable isolation or constraints.
Mode: ai-assisted. Look in: Check-then-act code: SELECT then INSERT or UPDATE in separate statements, if (balance >= amount) before update, count-based limits checked before insert, inventory decrement logic, coupon redemption checks | Locking and isolation: SELECT ... FOR UPDATE, FOR SHARE, SERIALIZABLE, REPEATABLE READ settings, isolation option on transaction starts, optimistic version checks
FAIL when:
  - SELECT stock then UPDATE stock = stock - 1 in application code with no lock or conditional
  - Coupon redeemed check by SELECT followed by INSERT with no unique constraint
PASS/ACCEPT when:
  - Invariant-protecting flows use a locking read, serializable isolation, a conditional update or a unique constraint
  - Conditional UPDATE ... WHERE stock > 0 with rows-affected check
  - SELECT ... FOR UPDATE inside a transaction
  - Unique constraint guarding the invariant
Exceptions:
  - Idempotent single-statement updates.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TXN-003`

## DB-TXN-004 Retry on serialization failures and deadlocks
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Deadlock and serialization errors are expected under load and must be retried.
Checks:
  - Check transactional code retries those specific errors a bounded number of times.
Mode: ai-assisted. Look in: Error codes for retry: 40001 (serialization_failure), 40P01 (deadlock_detected), ER_LOCK_DEADLOCK 1213, ER_LOCK_WAIT_TIMEOUT 1205, isRetryable, retry_on serialization, TransactionRetry wrappers | Retry helpers: withRetry, retryTransaction, backoff wrappers around transaction calls, ORM built-in retry options
FAIL when:
  - Transaction catch block returns a 500 on deadlock with no retry
  - Unbounded retry loop on serialization errors
PASS/ACCEPT when:
  - Serialization failures and deadlocks are retried a bounded number of times and do not surface to users
  - ORM or driver wrapper performing bounded retries on 40001 and 40P01
  - Single-writer workload
Exceptions:
  - Workloads with no concurrent writers.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TXN-004`

## DB-TXN-005 Respect Firestore and MongoDB transaction limits
medium | conditional | fix risk moderate | autofix none | requires: nosqlDatabase
Intent: Transactions have size, duration and contention limits that cause aborts when ignored.
Checks:
  - Check transactions are short, keep writes within documented limits and avoid hot documents.
Mode: ai-assisted. Look in: Firestore transactions: runTransaction, Transaction.get, WriteBatch with many writes, batch.commit loops, transaction callbacks with network calls | MongoDB transactions: startSession, withTransaction, session.startTransaction, transaction blocks with bulk writes over large collections
FAIL when:
  - runTransaction that loops over all user documents and writes each one
  - Mongo transaction that bulk-updates tens of thousands of documents
  - Transaction callback that calls an HTTP API
PASS/ACCEPT when:
  - Transactions are short, bounded in writes and avoid hot documents
  - Single-document atomic operation
  - Counters implemented with sharded or distributed counters
Exceptions:
  - Single-document atomic operations.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TXN-005`

## TST-INT-001 Integration tests for data access queries
medium | recommendation | fix risk moderate | autofix none | requires: none | confirm: Project has a data-access layer with custom queries, transactions or constraints
Intent: Query behavior, constraints and transactions are poorly validated by mocks.
Checks:
  - Check repositories are tested against a real engine or emulator including constraint violations.
Mode: ai-assisted. Look in: repository, dao, store or query files with custom SQL or query builder calls | testcontainers usage, docker-compose test services, in-memory sqlite setup | Firestore emulator or mongodb-memory-server configuration | test files that construct the repository with a mocked client
FAIL when:
  - Repository logic is tested only with a mocked database client
  - No test exercises a unique or foreign key constraint or a transaction boundary
PASS/ACCEPT when:
  - Repository tests run against a real engine or emulator and cover constraint violations
  - Thin ORM calls with no custom query logic (per exceptions)
  - Emulator-based tests, for example a Firestore emulator
Exceptions:
  - Thin ORM calls with no custom queries.
Full procedure and acceptance criteria: `qualityguard rules explain TST-INT-001`
