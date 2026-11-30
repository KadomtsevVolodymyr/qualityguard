# Redis guidance for QualityGuard

Verify command names, client options and defaults against current Redis docs before reporting.

## Where the code lives
- Connection: `redis://`, `rediss://` (TLS), `createClient(`, `new Redis(`, `redis.Redis(`, `redis.NewClient(`, `Jedis`, `StackExchange.Redis`.
- Cache layers: `cache/`, `*Cache*` services, decorators for `get`/`set` with TTL.
- Sessions and rate limits: session stores, `INCR` plus `EXPIRE` patterns, rate-limit middleware.
- Queues: `bullmq`, `sidekiq`, `resque`, Celery with Redis broker, Laravel queues.

## Request validation
- Keys built from user input must be namespaced and validated: a key like `user:${id}` with unvalidated `id` can read other namespaces (`id = "x:admin"`). Validate the key component format.
- Values are opaque strings; serialize with a versioned schema and validate on read. Deserializing untrusted values with `pickle`, Java native serialization or `eval`-like parsers is a finding.
- Avoid `KEYS` with user patterns and `EVAL` with interpolated scripts; use `SCAN` with bounded counts.

## Auth and access control
- Require authentication: `requirepass` (legacy) or ACL users (`ACL SETUSER`). Give each service a user with command and key-pattern restrictions (`~prefix:*`, `+get +set`).
- Disable or restrict the `default` user in production (`ACL SETUSER default off` or set a strong password).
- Dangerous commands: `FLUSHALL`, `FLUSHDB`, `CONFIG`, `DEBUG`, `KEYS`, `MONITOR` should be renamed or denied via ACL for app users.
- Network: bind to private interfaces, `protected-mode yes`; never expose port 6379 publicly. TLS via `tls-port` for remote links.
- Valid equivalents: managed Redis with VPC-only access and ACL in place.

## Error handling
- Handle connection errors and `READONLY` (replica writes), `OOM command not allowed` (maxmemory reached), `NOAUTH`, `WRONGPASS`.
- Cache misses must not fail requests: fall back to the source of truth, and treat cache outages as degraded, not fatal, unless documented.
- Do not return Redis errors to clients.

## Transactions and atomicity
- `MULTI`/`EXEC` for atomic command batches; `WATCH` for optimistic locking; Lua scripts (`EVAL`/`EVALSHA`) for atomic compound logic.
- Check-then-set without `SET key value NX` or `WATCH` is a race condition finding (for locks, use `SET key token NX PX ms` with a safe release script).
- Redlock is contested; a single-node lock with token-checked release is common.

## Pooling and connections
- Clients are multiplexed; one connection per process is often enough for `ioredis`. Creating a client per request is a finding.
- Set `connectTimeout`, `commandTimeout` (ioredis), `socket_timeout` (redis-py), `retry_strategy` with bounds.
- Blocking commands (`BLPOP`, `XREAD BLOCK`) need dedicated connections.

## TTL and memory
- Every cache key needs a TTL (`EX`/`PX`) unless the key is explicitly persistent. Missing TTLs cause unbounded memory growth.
- Check `maxmemory` and `maxmemory-policy`; `noeviction` with a cache workload is a finding.
- Large values and unbounded lists or sorted sets are findings.

## Persistence and durability
- Cache-only Redis: persistence may be off. Queue or session data: AOF (`appendonly yes`) or managed durability is needed; document the tradeoff.

## Migrations
- Key schema changes: version the key prefix (`v2:user:...`) and migrate lazily; avoid bulk `KEYS` rewrites.

## Secrets and TLS
- Passwords and ACL credentials from environment or secret store; `rediss://` for remote TLS with certificate verification (`rejectUnauthorized`/`tls` options).

## Logging and observability
- Log command errors and slowlog entries (`SLOWLOG GET`), not values.
- Health checks: `PING` with timeout; readiness only.

## Rate limiting
- `INCR` + `EXPIRE` fixed windows are simple but allow bursts at boundaries; sliding windows via sorted sets or token bucket Lua scripts. Ensure `EXPIRE` is set on the first increment (race if separate calls: use `SET NX EX` or Lua).

## Webhooks, idempotency and queues
- Idempotency keys stored with `SET key 1 NX EX ttl` before processing.
- Streams: consumer groups with `XACK`; pending entries need reclaim (`XAUTOCLAIM`).

## Common false positives
- Test setups with `redis-memory-server` or a local unauthenticated instance on `127.0.0.1`.
- `KEYS` in one-off admin scripts that are not in request paths.
- Cache keys with constant prefixes and hashed user identifiers.

## Verify against current docs
- ACL syntax and default user behavior for the deployed version.
- Client library option names (`commandTimeout`, `socket_timeout`) per version.
