# MongoDB guidance for QualityGuard

Verify operator names, driver APIs and defaults against current MongoDB docs before reporting.

## Where the code lives
- Connection: `mongodb://`, `mongodb+srv://`, `MongoClient(`, `mongoose.connect(`, `AsyncIOMotorClient`, `mongo.Connect`.
- Models and schemas: `models/`, `schemas/`, Mongoose `new Schema(`, Pydantic or ODM models, Spring `@Document`.
- Queries: repository layers, `find(`, `aggregate(`, `updateOne(`, `$where`.
- Index definitions: `createIndex`, `ensureIndex`, Mongoose `index: true`, `schema.index(`.

## Request validation
- Validate at the boundary (Pydantic, zod, Joi, JSON Schema) and at the server: `$jsonSchema` validator via `createCollection` with `validator` and `validationAction: 'error'`. Schemaless collections with unvalidated writes are a finding for shared data.
- Operator injection: user input passed directly as a query object allows `$ne`, `$gt`, `$where`. Flag `req.body` or `req.query` used as a filter. Coerce to expected primitive types or use an allowlist.
- Mongoose: `sanitizeFilter` option or explicit casting; `strictQuery` (Mongoose 7+ defaults to strict).
- `$where` and server-side JavaScript: disable (`javascriptEnabled=false` in `mongod`) unless required.
- Use `ObjectId` parsing with validation (`ObjectId.isValid` is not sufficient; check the 24-hex form or use a typed parser).

## Auth and access control
- Enable `authorization` in `mongod`; create users with least-privilege roles (`read`, `readWrite` on specific databases). Avoid `root` or `dbOwner` in apps.
- Tenant scoping: include tenant id in every filter; no native RLS. Flag repository methods with id-only filters.
- Atlas or cloud: IP access lists and private endpoints; check for `0.0.0.0/0`.
- Valid equivalents: database-per-tenant isolation when enforced by the connection layer.

## Error handling
- Duplicate key error: code `11000` (`E11000`). Map it to conflict responses.
- Write concern errors and network errors: retry with the driver's retryable writes (`retryWrites=true`, default in modern drivers) rather than custom loops where possible.
- Do not return raw driver errors to clients.

## Transactions and writes
- Multi-document transactions need a replica set; use `session.withTransaction(...)` (drivers) so retries of transient errors happen.
- Read and write concerns: `w: 'majority'` for durable writes; `readConcern: 'majority'` for reads that must not roll back.
- Atomic single-document updates with `$inc`, `$set` and conditional filters are usually preferable to transactions for simple cases.
- Do not perform read-modify-write without a version field or conditional filter.

## Pooling and connections
- Driver pool options: `maxPoolSize`, `minPoolSize`, `maxIdleTimeMS`, `serverSelectionTimeoutMS`, `connectTimeoutMS`, `socketTimeoutMS`. Mongoose uses `maxPoolSize`.
- Create one client per process and reuse it; creating a client per request is a finding.
- Pool size times replicas must stay under server connection limits.

## Migrations
- Schema changes are data migrations: use `migrate-mongo`, `mongock`, or scripts with explicit versioning. Avoid running migrations from each replica at startup.
- Index creation on large collections: plan for build time; use rolling index builds on replica sets where applicable.

## Secrets and TLS
- Connection strings with credentials come from environment or secret store, never committed. Enable TLS (`tls=true`) for remote servers and verify certificates.

## Logging and observability
- Driver monitoring events; avoid logging full filters with personal data.
- Health checks: `ping` command via the client with a timeout; readiness only.

## Backups
- Check for Atlas backup config, `mongodump`/`mongorestore` schedules, or oplog-based PITR. Only report absence for repos that own the server.

## Webhooks and queues
- Change streams need a replica set; resume tokens must be persisted for at-least-once processing. Idempotent handlers are required.

## Common false positives
- `find({ _id: id })` where `id` is validated by a path parameter parser.
- Test fixtures with `mongodb-memory-server`.
- Mongoose `strict: false` on purpose-built flexible subdocuments with documented reason.

## Verify against current docs
- Operator availability by server version.
- Default `retryWrites` and `strictQuery` behavior in each driver version.
