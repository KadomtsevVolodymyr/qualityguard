# WebSocket guidance for QualityGuard

Verify library option names and upgrade behavior against current docs for the library in use before reporting.

## Where the code lives
- Servers: `new WebSocket.Server(`, `new WebSocketServer(`, `socket.io` `new Server(`, `@WebSocketGateway` (NestJS), `@fastify/websocket` routes, gorilla `upgrader.Upgrade(`, Django Channels `consumers.py`, `asgi.py`.
- Clients: `new WebSocket(`, `io(` from socket.io-client, reconnection logic.
- Message handlers: `on('message'`, `@SubscribeMessage`, `socket.on(`, consumer `receive` methods.

## Handshake: origin and authentication
- The HTTP upgrade request is not covered by CORS. Check the `Origin` header explicitly against an allowlist; accepting any origin lets other sites open authenticated sockets when cookies are used (cross-site WebSocket hijacking).
- Authenticate during the handshake: validate the token or session cookie before accepting the upgrade. Authenticating only after the first message leaves unauthenticated sessions open.
- Tokens in the query string are logged by proxies; prefer cookies (with `SameSite` and origin check) or a first-message token with a short timeout.
- Socket.IO: `io.use((socket, next) => ...)` for auth; `cors.origin` configured explicitly.
- NestJS gateways: guards on `@WebSocketGateway` with `canActivate` for the handshake context.
- Valid alternative: gateway-enforced auth on the upgrade with identity forwarded in trusted headers.

## Authorization per message
- Each message that reads or changes data is authorized against the sender's identity and the target resource (rooms, channels, documents).
- Joining rooms or channels: check membership on join, not only on connect. Client-supplied room names are a finding if unchecked.
- Broadcasting: do not fan out a message to all clients by default if it contains private data.

## Input validation
- Parse messages as JSON with a size cap (`maxPayload` in `ws`, `maxHttpBufferSize` in Socket.IO, Django Channels message size settings). Unbounded payloads are a DoS finding.
- Validate message type, shape and field ranges with a schema (zod, Joi, pydantic, class-validator with `ValidationPipe`).
- Never eval or dynamically dispatch on client-provided method names without an allowlist.

## Abuse and rate limiting
- Limit messages per second per connection and connections per client IP or user; close abusive sockets with a policy close code.
- Limit concurrent connections per user; limit subscriptions per connection.
- Heartbeats: ping and pong (`ws` `ping()`, Socket.IO `pingInterval`/`pingTimeout`) to detect dead connections; without them, resources leak.

## Transport
- Use `wss://` only. Plaintext `ws://` in production is a finding; check the TLS termination at the proxy and that the proxy supports upgrades (`Upgrade` and `Connection` headers).
- Proxies need idle timeouts longer than heartbeat intervals.

## Errors and logging
- Send generic error messages to clients; log details server-side.
- Do not log message bodies with personal data or tokens; log connection id, user id, event type.
- Close codes: use standard codes (1008 policy violation, 1011 internal error) consistently.

## Reconnection and state
- Clients reconnect with backoff and jitter; servers must re-authenticate on reconnect and must not trust previously sent state.
- Idempotent handling of replayed messages after reconnect (message ids).

## Scaling
- Multi-instance deployments need a pub/sub backplane (Redis adapter for Socket.IO, Redis or NATS pub/sub) and sticky sessions or a stateless transport fallback. Missing backplane with broadcast features is a correctness finding.

## Common false positives
- Local development servers on `ws://localhost`.
- Public broadcast channels with non-sensitive data, when documented.
- Test harnesses that connect without a browser Origin header.

## Verify against current docs
- `ws` option names (`verifyClient`, `maxPayload`) and Socket.IO defaults for the installed version.
- Proxy idle timeout defaults for the chosen load balancer.
