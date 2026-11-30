# gRPC guidance for QualityGuard

Verify option and interceptor names against current gRPC docs for each language before reporting.

## Where the contract lives
- Schemas: `*.proto`, often in `proto/` or a shared repo; `buf.yaml`, `buf.gen.yaml`, `buf.lock`.
- Generated code: `*_pb2.py`, `*.pb.go`, `*.pb.cc`, generated Java/C# under `gen/` or `generated/`.
- Servers: `grpc.NewServer(`, `grpc.Server(`, `Grpc.AspNetCore` services, `@grpc/grpc-js` `Server`, grpcio `server()`.
- Clients: `grpc.Dial`, `NewClient`, `grpc.insecure_channel`, `ManagedChannelBuilder`, `grpc.credentials`.

## Transport security
- Production channels use TLS (`grpc.WithTransportCredentials(credentials.NewTLS(...))`, `ssl_channel_credentials`, `ServerCredentials`). `grpc.WithInsecure()` / `insecure_channel` / `ChannelCredentials.createInsecure()` in production code is a finding.
- Mutual TLS is a valid service-to-service control; verify certificate rotation.
- Plaintext inside a service mesh with mTLS enforced by the mesh is a valid equivalent when documented.

## Authentication and authorization
- Authenticate per call with metadata (`authorization` key) through interceptors (`UnaryInterceptor`, `ServerInterceptor`, `grpc.UnaryInterceptor`, `ServerInterceptors`) or per-channel call credentials.
- Interceptors must cover streaming RPCs too (`StreamInterceptor` in Go, stream interceptors in Java and Node).
- Authorization per method and per object, as in REST: a valid token is not authorization for every resource.
- Metadata keys are lowercase; check that tokens are not logged in metadata dumps.

## Input validation
- Protobuf enforces types, not ranges or formats. Validate lengths, enums (`UNRECOGNIZED` or unknown enum values), and required semantics in handlers.
- Protoc-gen-validate (`buf` plugin `protovalidate`) provides declarative validation; a valid control if generated and enforced server-side.
- Bound repeated fields and `bytes` sizes; set `grpc.MaxRecvMsgSize` / server receive limits (defaults are 4 MiB in many languages).

## Deadlines and timeouts
- Every client call sets a deadline (`context.WithTimeout` in Go, `withDeadlineAfter` in Java, `deadline` in Python, `deadline` option in Node). Calls without deadlines are findings.
- Servers check `ctx.Err()` or cancellation in long handlers and streams.

## Errors
- Use status codes (`codes.InvalidArgument`, `codes.PermissionDenied`, `codes.Unauthenticated`, `codes.NotFound`). Do not return raw internal errors; use `status.Errorf` with sanitized messages.
- Use error details (`google.rpc.Status`) for structured client info, without internal identifiers.

## Rate limiting and abuse
- Server-side rate limits via interceptors or gateway (Envoy, service mesh). Keepalive settings bound idle connections (`keepalive.ServerParameters`, `MaxConnectionAge`).
- Streaming RPCs need limits on messages per stream and stream count.

## Retries and idempotency
- Retry policies via service config are valid only for idempotent methods; mark non-idempotent methods and do not retry them. Use `idempotency_level` in method options where supported.
- Mutations need idempotency keys in the request for safe retries.

## Health checks and reflection
- Standard health service (`grpc.health.v1`), with liveness separate from readiness.
- Server reflection (`reflection.Register`) exposes schemas; enable in development, disable or protect in production.

## Versioning and compatibility
- Do not reuse field numbers; mark removed fields as `reserved`. Breaking changes need a new package version (`v2`).
- buf breaking checks (`buf breaking`) in CI are a valid control.

## Logging and observability
- Use interceptors for structured logs and OpenTelemetry tracing; do not log request messages containing personal data.

## Common false positives
- Plaintext listeners on `localhost` in tests and local tooling.
- Generated code files flagged for style issues.
- Reflection enabled in development builds guarded by config.

## Verify against current docs
- Per-language channel credential APIs and default max message sizes.
- protovalidate availability in the chosen toolchain.
