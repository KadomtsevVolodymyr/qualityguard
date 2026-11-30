# tenant-isolation-and-cache-stores: rule instructions

Generated from the rule registry. Do not edit by hand.

## DB-TEN-001 Tenant scope on every query
critical | conditional | fix risk high | autofix none | requires: multiTenant
Intent: A single unscoped query can leak one tenant's data to another.
Checks:
  - Review data access for a tenant predicate on reads and writes and a central enforcement point.
Mode: ai-assisted. Look in: Tenant fields: tenant_id, tenantId, organization_id, orgId, workspace_id, workspaceId in models, DDL and queries | Query sites: find(, findMany(, select, update, delete, where(, raw SQL and Mongo filters; central repository or data-access layer with tenant injection; middleware setting current tenant
FAIL when:
  - findById(req.params.id) on a tenant table with no tenant predicate
  - UPDATE ... WHERE id = ? with no tenant_id
  - tenant_id taken from the request body on create
PASS/ACCEPT when:
  - Every read, update and delete is scoped by the authenticated tenant at a single enforcement point
  - Repository layer that injects the tenant filter on every query
  - Row-level security enforcing tenant predicate (DB-TEN-002)
  - Global reference data intentionally shared across tenants
Exceptions:
  - Global reference data intentionally shared.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TEN-001`

## DB-TEN-002 Row-level security as defence in depth
high | recommendation | fix risk moderate | autofix none | requires: multiTenant, sqlDatabase
Intent: Database-enforced policies protect against application bugs that forget a filter.
Checks:
  - Check RLS policies exist, are enabled and forced for application roles and connections set the tenant context.
Mode: ai-assisted. Look in: RLS DDL: ENABLE ROW LEVEL SECURITY, FORCE ROW LEVEL SECURITY, CREATE POLICY, current_setting('app.tenant_id'), set_config('app.tenant', ...) calls | Connection role config: GRANT statements, BYPASSRLS, superuser connection strings, SET ROLE in migrations
FAIL when:
  - Tenant tables with no RLS policy
  - Application connects as the table owner or a superuser, so RLS does not apply
  - Tenant context never set on the connection
PASS/ACCEPT when:
  - RLS is enabled and forced on tenant tables and the runtime role is subject to it with tenant context set
  - Separate database per tenant
  - Admin tooling on a documented bypass role that the app runtime does not use
Exceptions:
  - Separate database per tenant.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TEN-002`

## DB-TEN-003 Firestore security rules enforce tenant boundaries
critical | conditional | fix risk moderate | autofix none | requires: multiTenant, nosqlDatabase
Intent: Client-reachable Firestore needs rules, since queries from clients bypass your server logic.
Checks:
  - Check rules restrict reads and writes by authenticated tenant and rules are tested with the emulator.
Mode: ai-assisted. Look in: Rules files: firestore.rules, firebase.json firestore rules path, rules_version lines, match /databases/{database}/documents paths with request.auth.uid or tenant claims | Client access: Firestore calls from client code (Flutter cloud_firestore, web firebase/firestore, Swift Firestore, Android Firestore) on tenant collections
FAIL when:
  - allow read, write: if true on a tenant collection
  - Rules check only request.auth != null with no tenant match
  - Client writes to tenant docs with no ownership check
PASS/ACCEPT when:
  - Client rules restrict every tenant collection by authenticated tenant and emulator tests deny cross-tenant access
  - Server-only access via Admin SDK with deny-all client rules
  - Rules generated from a tested template with emulator tests
Exceptions:
  - Server-only access with the Admin SDK and deny-all client rules.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TEN-003`

## DB-TEN-004 Tenant-prefixed cache and key names
high | conditional | fix risk moderate | autofix none | requires: multiTenant
Intent: Shared cache keys without tenant identifiers can serve one tenant another's data.
Checks:
  - Check cache keys and queue names include tenant identity wherever content differs per tenant.
Mode: ai-assisted. Look in: Cache keys: cache.get(, redis.get(, set(, key templates containing ids, cache key builders, memoize keys | Queue names and topics: queue names, topic names, job names built from entity names, pub/sub channels
FAIL when:
  - Cache key 'user:profile:' + userId where the user id is not tenant-scoped and ids can repeat across tenants
  - Shared 'dashboard' key holding per-tenant data
PASS/ACCEPT when:
  - Per-tenant cache keys and queue names include the tenant identity
  - Tenant id in every key prefix
  - Hashed key namespace that includes tenant identity
  - Truly global content with a documented shared key
Exceptions:
  - Truly global content.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TEN-004`

## DB-RED-001 Redis keys have expiry unless intentionally durable
medium | conditional | fix risk low | autofix none | requires: nosqlDatabase | confirm: Project uses Redis and not only another document store
Intent: Keys without TTL accumulate until memory is exhausted.
Checks:
  - Check cache writes set TTLs and review keys that persist by design.
Mode: ai-assisted. Look in: Redis writes: set(, setex(, SET with EX or PX, hset(, sadd(, zadd(, lpush(, incr( without expire, redis.set(key, value) calls | Expiry calls: expire(, EXPIRE, pexpire, ttl options in client libraries, maxmemory-policy config
FAIL when:
  - Keys written with set() and no expiry for per-user or per-request data
  - Counter or set grows per event with no expire or trim
PASS/ACCEPT when:
  - Cache writes have TTLs and durable keys are documented
  - Keys with TTL set at write
  - Durable keys documented in code as primary store with persistence and sizing
  - Eviction policy that removes old keys (allkeys-lru, volatile-ttl) with capacity planning
Exceptions:
  - Redis used as primary store with persistence and sizing.
Full procedure and acceptance criteria: `qualityguard rules explain DB-RED-001`

## DB-RED-002 No blocking Redis commands on production datasets
medium | conditional | fix risk low | autofix none | requires: nosqlDatabase | confirm: Project uses Redis and not only another document store
Intent: KEYS, FLUSHALL and large range scans block the single-threaded server.
Checks:
  - Search for KEYS, SMEMBERS on huge sets and unbounded HGETALL in request paths.
Mode: ai-assisted. Look in: Blocking commands: KEYS, FLUSHALL, FLUSHDB, SMEMBERS, HGETALL, LRANGE 0 -1, ZRANGE 0 -1, SINTER, SUNION, DEBUG, MONITOR in client code | Iteration helpers: scan_iter, SCAN, hscan, sscan, ZSCAN usage
FAIL when:
  - redis.keys('user:*') in a request handler
  - HGETALL on a hash that grows per user in a request path
PASS/ACCEPT when:
  - Iteration uses SCAN with bounded batches and no blocking command runs on request paths
  - SCAN with COUNT for iteration
  - Maintenance script run offline
  - Commands disabled by server configuration (rename-command)
Exceptions:
  - Development scripts.
Full procedure and acceptance criteria: `qualityguard rules explain DB-RED-002`

## DB-RED-003 Redis eviction policy matches usage
medium | conditional | fix risk moderate | autofix none | requires: nosqlDatabase | confirm: Project uses Redis and not only another document store
Intent: A cache and a durable store need opposite eviction behavior.
Checks:
  - Check maxmemory-policy and persistence settings match whether data is disposable.
Mode: ai-assisted. Look in: Redis config: redis.conf, maxmemory, maxmemory-policy, appendonly, save, rdb settings in docker-compose, Terraform elasticache parameter groups, Helm values | Usage classification: separate Redis clients or URLs for cache and for durable data, key prefixes that mark data as cache vs queue vs store
FAIL when:
  - Durable data (sessions, job state, payments) stored on an instance with allkeys-lru
  - Cache and durable data mixed on one instance with noeviction and no capacity headroom
PASS/ACCEPT when:
  - Durable data sits on an instance without eviction and caches have a bounded eviction policy
  - Separate Redis instances for cache and durable data
  - Managed service fixed profile reviewed by the owner
Exceptions:
  - Managed services with fixed profiles reviewed by owner.
Full procedure and acceptance criteria: `qualityguard rules explain DB-RED-003`

## DB-RED-004 Distributed locks with expiry and ownership
high | conditional | fix risk moderate | autofix none | requires: nosqlDatabase | confirm: Project uses Redis for distributed locks
Intent: Locks without TTL or owner checks leave stuck resources or release another holder's lock.
Checks:
  - Check locks set NX with expiry, use unique tokens for release and tolerate lock loss.
Mode: ai-assisted. Look in: Lock acquisition: SET key token NX PX, SETNX with EXPIRE in separate calls, redlock, redis-lock, node-redlock, Redisson RLock, lock() helpers around redis clients | Release paths: DEL key, Lua scripts that compare token before delete, unlock functions, finally blocks around lock release
FAIL when:
  - SETNX followed by a separate EXPIRE call (crash between the two leaves a stuck lock)
  - DEL lock_key on release with no owner token check
  - Lock with no expiry
PASS/ACCEPT when:
  - Locks are set atomically with NX and TTL, released only by the owner token, and lock loss is tolerated
  - Redlock or Redisson with owner tokens
  - Locks used only as advisory optimisation
  - Correctness enforced by fencing tokens or database unique constraints
Exceptions:
  - Locks that are advisory optimisations only.
Full procedure and acceptance criteria: `qualityguard rules explain DB-RED-004`

## DB-FST-001 Avoid Firestore write hotspots
medium | conditional | fix risk moderate | autofix none | requires: nosqlDatabase
Intent: Sequential document IDs and single-document counters exceed per-document write limits.
Checks:
  - Check high-rate writes avoid monotonically increasing keys and single hot documents.
Mode: ai-assisted. Look in: Firestore writes: collection(...).add(, .doc(id).set(, .update(, FieldValue.increment, runTransaction counters, doc IDs built from timestamps or sequences | Counter and sequence patterns: counter documents, shards, numeric id generation, auto-increment emulation
FAIL when:
  - Document ID set to Date.now() or a sequence number on a high-write collection
  - Single document incremented on every request via FieldValue.increment
PASS/ACCEPT when:
  - High-rate collections use random or hashed IDs and sharded counters
  - Auto-generated Firestore IDs
  - Distributed counter with N shard documents summed at read
  - Low write volume collections
Exceptions:
  - Low write volume.
Full procedure and acceptance criteria: `qualityguard rules explain DB-FST-001`

## DB-FST-002 Bounded Firestore reads and listeners
medium | conditional | fix risk moderate | autofix none | requires: nosqlDatabase
Intent: Unbounded queries and long-lived listeners drive cost and latency.
Checks:
  - Check queries use limit, listeners are detached and read-heavy lists are paginated.
Mode: ai-assisted. Look in: Firestore queries: collection(...).get(), .where(, .orderBy(, .snapshots(, onSnapshot(, addSnapshotListener, streams from Firestore, Flutter StreamBuilder over Firestore streams | Limits and cleanup: .limit(, startAfter, pagination helpers, listener unsubscribe calls, dispose or cancel of subscriptions
FAIL when:
  - Collection get() with no limit on a growing collection
  - onSnapshot subscription in a widget or component with no cancel or unsubscribe
  - Listener attached on every screen visit and never removed
PASS/ACCEPT when:
  - Lists use limit and pagination
  - Every listener has a matching detach on lifecycle end
  - Paginated query with limit and cursor
  - Listener cancelled in dispose or useEffect cleanup
  - State management library that owns subscription lifecycle
Exceptions:
  - Small fixed collections.
Full procedure and acceptance criteria: `qualityguard rules explain DB-FST-002`
