# graphql-and-grpc-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## API-GQL-001 GraphQL depth and complexity limits
high | conditional | fix risk moderate | autofix none | requires: graphql
Intent: Deeply nested or aliased queries can exhaust servers with a single request.
Checks:
  - Verify query depth, complexity or cost limits and persisted queries or timeouts exist.
Mode: ai-assisted. Look in: Server setup: ApolloServer plugins, graphql-depth-limit, graphql-query-complexity, graphql-cost-analysis, Yoga plugins, graphene depth checks, Strawberry extensions, gqlgen complexity, graphql-java MaxQueryDepthInstrumentation | Execution timeouts and persisted queries: persistedQueries, APQ, timeout settings in the GraphQL HTTP handler
FAIL when:
  - GraphQL endpoint with no depth, complexity or cost validation and no persisted queries
  - Recursive types allow unbounded nesting with no guard
PASS/ACCEPT when:
  - Queries are rejected before execution when depth or cost exceeds a limit
  - Only allowlisted operations run on the public endpoint
  - Persisted-query allowlist that rejects arbitrary documents
  - Gateway-level cost analysis configured in repo infrastructure
  - Private schema reachable only by trusted first-party code
Exceptions:
  - Private schemas queried only by trusted first-party code.
Full procedure and acceptance criteria: `qualityguard rules explain API-GQL-001`

## API-GQL-002 Introspection and debug tooling restricted in production
medium | recommendation | fix risk low | autofix none | requires: graphql
Intent: Open introspection and playgrounds expose the whole schema to unauthenticated callers.
Checks:
  - Check production config disables or protects introspection and GraphQL IDE tools unless the API is public by design.
Mode: ai-assisted. Look in: Introspection config: introspection: true or false, NoSchemaIntrospectionCustomRule, disableIntrospection, graphql-depth-limit introspection checks, Apollo introspection env flags | Playground and IDE tools: playground: true, GraphiQL enabled, Apollo Sandbox, graphql-playground-middleware, /graphiql or /playground routes
FAIL when:
  - Introspection enabled in production config with no auth
  - GraphQL playground served on the production endpoint for anonymous users
PASS/ACCEPT when:
  - Introspection and IDE tools are disabled or gated in production
  - Public-by-design schema is documented as intentional
  - Introspection enabled for a public API that documents its schema by design
  - Introspection and IDE behind authentication on the endpoint
Exceptions:
  - Public developer APIs that intentionally document their schema.
Full procedure and acceptance criteria: `qualityguard rules explain API-GQL-002`

## API-GQL-003 Batching to avoid resolver N+1
medium | conditional | fix risk moderate | autofix none | requires: graphql
Intent: Per-item resolver queries multiply database load with list size.
Checks:
  - Check nested resolvers use batching such as DataLoader or joins.
Mode: ai-assisted. Look in: Batching libraries: DataLoader (dataloader, graphql-dataloader), @nestjs graphql loaders, strawberry DataLoader, graphql-java batch loaders, gqlgen dataloaden | Resolvers that call data access per field: fields on list types that call repository.findById, ORM lazy loads, fetch inside nested resolvers
FAIL when:
  - Nested resolver on a list type calls a per-id query for each parent item
  - ORM lazy relation accessed inside a list resolver with no eager loading
PASS/ACCEPT when:
  - Nested lookups are batched so query count does not grow with list size
  - DataLoader or equivalent batch loader scoped per request
  - Parent resolver that loads nested data with a join or IN query
  - Resolvers reading in-memory or cached values
Exceptions:
  - Resolvers over in-memory data.
Full procedure and acceptance criteria: `qualityguard rules explain API-GQL-003`

## API-GQL-004 Deliberate nullability and error handling in schema
low | recommendation | fix risk moderate | autofix none | requires: graphql
Intent: Over-using non-null fields turns one failed field into a nulled parent and lost data.
Checks:
  - Review non-null fields backed by fallible sources and error extension codes.
Mode: ai-assisted. Look in: Schema definitions: .graphql SDL files, typeDefs, type-graphql @Field(() => X) without nullable, Strawberry field types, graphql-java NonNull types, gqlgen schema.graphql | Error handling: extensions code, GraphQLError, formatError, union result types for failures
FAIL when:
  - Non-null field resolved from an external service so one failure nulls the whole parent list item
  - Failure surfaces only as a generic error string with no code
PASS/ACCEPT when:
  - Fallible fields are nullable or use union results
  - Errors include a typed code in extensions
  - Non-null fields backed only by local computation or required data
  - Result unions that carry typed errors for failable operations
  - Internal schema with clients released together
Exceptions:
  - Fields that are always computed locally.
Full procedure and acceptance criteria: `qualityguard rules explain API-GQL-004`

## API-GRP-001 Deadlines on gRPC calls
high | conditional | fix risk low | autofix none | requires: grpc
Intent: Calls without deadlines can hang indefinitely and pile up.
Checks:
  - Verify clients set deadlines and servers honor cancellation.
Mode: ai-assisted. Look in: Client calls: stub.method(, client.Method(, WithTimeout, context.WithDeadline, grpc.CallOptions deadline, CallOptions.withDeadlineAfter, deadline= in Python, Channel interceptors | Server handlers: context cancellation checks (ctx.Done, ServerContext.isCancelled, context.is_active)
FAIL when:
  - Client stub call with no deadline or timeout and no interceptor default
  - Server handler ignores context cancellation in a long loop
PASS/ACCEPT when:
  - Every call has a bounded deadline propagated downstream
  - Server checks cancellation during long work
  - Default deadline applied by a channel interceptor
  - Streaming RPC with explicit keepalive and documented lifetime
Exceptions:
  - Long-lived streaming RPCs with explicit keepalive.
Full procedure and acceptance criteria: `qualityguard rules explain API-GRP-001`

## API-GRP-002 Correct gRPC status codes
medium | conditional | fix risk low | autofix none | requires: grpc
Intent: Mapping all failures to UNKNOWN or INTERNAL prevents clients from reacting correctly.
Checks:
  - Check handlers map errors to INVALID_ARGUMENT, NOT_FOUND, UNAVAILABLE and similar codes.
Mode: ai-assisted. Look in: Status codes: grpc.Status, StatusCode., Status.INVALID_ARGUMENT, codes.NotFound, RpcException, StatusRuntimeException, status.Error(codes., grpc.StatusCode, Google.Rpc.Status | Error mapping: interceptors or wrappers around handlers that convert exceptions to status codes
FAIL when:
  - Every handler error returned as Status.UNKNOWN or INTERNAL, including validation failures
  - Transient dependency failure returned as INTERNAL instead of UNAVAILABLE
PASS/ACCEPT when:
  - Each error class maps to a specific canonical status
  - Clients can tell retryable (UNAVAILABLE) from permanent (INVALID_ARGUMENT) failures
  - Central interceptor that maps domain errors to status codes
  - Prototype service with a documented shortcut
Exceptions:
  - Prototype services.
Full procedure and acceptance criteria: `qualityguard rules explain API-GRP-002`

## API-GRP-003 Protobuf field numbers never reused
high | conditional | fix risk high | autofix none | requires: grpc
Intent: Reusing or renumbering a field corrupts data for existing readers.
Checks:
  - Diff proto files for changed field numbers or types and check removed fields are reserved.
Mode: ai-assisted. Look in: Proto files: *.proto, buf.yaml, buf.lock, .proto files under proto/ or api/, reserved statements, field numbers (= N;) | Breaking-change tooling: buf breaking, protolock, CI steps comparing proto against the released version
FAIL when:
  - Field number changed or reused for a different field
  - Field type changed from int32 to string in a released message
  - Removed field with no reserved entry
PASS/ACCEPT when:
  - Removed fields are reserved by number and name
  - Field numbers and types are unchanged across releases, verified by a breaking-change check
  - buf breaking check in CI with failing exit on breaking changes
  - Proto file that has never been deployed
Exceptions:
  - Proto files that have never been deployed.
Full procedure and acceptance criteria: `qualityguard rules explain API-GRP-003`

## API-GRP-004 gRPC message size and streaming backpressure
medium | recommendation | fix risk moderate | autofix none | requires: grpc
Intent: Default message limits and unbounded streams cause failures or memory growth.
Checks:
  - Check max message sizes are intentional and streaming handlers respect flow control.
Mode: ai-assisted. Look in: Server and channel options: max_receive_message_length, max_send_message_length, grpc.max_receive_message_length, MaxInboundMessageSize, MaxRecvMsgSize, flow control settings | Streaming handlers: stream loops, server-streaming and bidi handlers that accumulate messages into lists before sending
FAIL when:
  - Streaming handler accumulates all items in memory before one message
  - Message payload can exceed the default 4 MB limit with no chunking or streaming
PASS/ACCEPT when:
  - Max message sizes are explicit and fit the largest legitimate payload
  - Large transfers are chunked or streamed with bounded buffers
  - Large data transferred by storage URL reference
  - Small fixed-size messages with defaults
Exceptions:
  - Small fixed-size messages.
Full procedure and acceptance criteria: `qualityguard rules explain API-GRP-004`
