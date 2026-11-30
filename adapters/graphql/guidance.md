# GraphQL guidance for QualityGuard

Verify server option names and plugin hooks against current docs for the framework in use before reporting. Framework specifics are in the framework adapters.

## Where the contract lives
- Schema: `*.graphql`, `schema.graphql`, code-first schemas (`typeDefs`, `@ObjectType`, `@Field`, `strawberry.type`, gqlgen `*.graphqls`).
- Resolvers: `resolvers/`, `*.resolver.ts`, `resolvers.py`, `graph/` (gqlgen).
- Server setup: `new ApolloServer(`, `createYoga(`, `mercurius`, `GraphQLModule`, `SchemaBuilder`.
- Client operations: `*.graphql` documents, `gql` tags, persisted query manifests.

## Authorization (primary risk)
- Authorization is per resolver or per field. Check every resolver that returns or mutates data for object-level and field-level checks (BOLA through nested fields is the common failure).
- Do not rely on the top-level query check: a field reachable through another type may return data the caller should not see.
- Authentication in context: verify the token in the context factory, not in each resolver only; resolvers still need authorization.
- Directives (`@auth`, `@hasRole`) are valid when enforced on every field they annotate; check that they are applied to sensitive types.
- Mutations: check authorization and validate input per mutation; mutations are not protected by being POST.

## Query cost and abuse
- Depth limit and complexity limit: `graphql-depth-limit`, `graphql-query-complexity`, or framework equivalents (Apollo validation rules, Strawberry extensions).
- Pagination on every list field: Relay connections with a server-enforced max `first`/`last`. Unbounded lists are findings.
- Batching: cap the number of operations per HTTP request if batching is enabled.
- Aliases multiply cost; cost analysis must count aliases.
- Persisted queries or an allowlist of operations in production are valid abuse controls.
- Rate limiting is per client or per IP at the gateway or in middleware, weighted by complexity where possible.

## Input validation
- Use typed input objects and custom scalars with validation (for example `EmailAddress`, `DateTime` parsing). Validate length and ranges in resolvers or schema directives.
- Avoid passing raw input to ORM filters without allowlisting fields; `where: JSON` inputs are findings unless each key is validated.

## Errors
- Hide internal errors: use the framework's masking (`maskedErrors` in Apollo, `formatError` hooks).
- Do not expose stack traces in `extensions` in production.
- Use error codes in `extensions.code` for client handling.
- Partial success: resolvers returning null with errors is valid GraphQL behavior; check that sensitive data is not leaked in the partial result.

## Introspection and schema exposure
- Disabling introspection in production reduces reconnaissance; it does not replace authorization. Flag introspection enabled alongside missing authorization, not introspection alone.
- Debug or playground UIs (GraphQL Playground, Apollo Sandbox) should be disabled in production or protected.

## N+1 and data loading
- Use DataLoader (or equivalent) for nested resolvers to batch database calls; per-field queries in lists are performance findings with DoS potential.

## Transactions
- A single mutation field maps to one transaction boundary; multi-field mutations must be atomic inside the resolver or fail as a unit.
- Retries on mutations need idempotency keys.

## Logging and observability
- Log operation name, complexity and duration; do not log variables that contain passwords, tokens or personal data.
- Tracing plugins (OpenTelemetry) are valid; ensure they do not capture full variables.

## Subscriptions
- Authenticate the WebSocket connection (`connectionParams` or `onConnect`), and authorize each subscription filter. Subscriptions without per-subscription authorization are findings.

## Webhooks and file uploads
- Multipart upload spec (`graphql-multipart-request-spec`): cap file sizes and count.

## Common false positives
- Public read-only schemas where all fields are intentionally public.
- Introspection enabled in development configuration.
- Generated schema files and codegen artifacts.

## Verify against current docs
- Current Apollo Server or framework plugin hook names.
- Default introspection and debug settings for the version in use.
