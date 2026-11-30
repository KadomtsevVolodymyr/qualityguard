# websocket-and-webhook-quality: rule instructions

Generated from the rule registry. Do not edit by hand.

## API-WSK-001 WebSocket handshake authentication and origin checks
high | conditional | fix risk moderate | autofix none | requires: websockets
Intent: Authenticating only after connection or ignoring Origin enables hijacking and unauthorised subscriptions.
Checks:
  - Verify the upgrade request is authenticated, Origin is checked for browsers, and authorization is rechecked per channel.
Mode: ai-assisted. Look in: WebSocket server setup: ws, socket.io, Socket.IO allowRequest and origins options, Django Channels AuthMiddlewareStack, FastAPI websocket endpoints, Gorilla upgrader CheckOrigin, Spring WebSocketHandler registration, ASP.NET WebSocket accept | Auth on upgrade: token in query string or headers read in connection or handshake handler, verifyClient callbacks
FAIL when:
  - Connection accepted before a token is checked, with auth only on the first message
  - No Origin check when cookies authenticate the socket
  - Subscribe to a channel by id with no authorization check
PASS/ACCEPT when:
  - Unauthenticated or cross-origin upgrades are refused at handshake
  - Channel subscriptions check authorization
  - Gateway that terminates the upgrade and authenticates
  - Public read-only broadcast feed with no per-user data
Exceptions:
  - Public read-only broadcast feeds.
Full procedure and acceptance criteria: `qualityguard rules explain API-WSK-001`

## API-WSK-002 WebSocket heartbeat and dead connection cleanup
medium | conditional | fix risk low | autofix none | requires: websockets
Intent: Half-open connections leak memory and file descriptors.
Checks:
  - Check ping or pong intervals and idle timeouts close dead sockets and free subscriptions.
Mode: ai-assisted. Look in: Heartbeat config: ping, pong, pingInterval, pingTimeout, heartbeat, setInterval with ping, socket.io pingInterval/pingTimeout, WebSocket ping frames, idle timeout settings | Cleanup handlers: on close, on disconnect, subscriptions removed in close handlers, terminate() calls
FAIL when:
  - No ping or idle timeout and close handler missing so subscriptions remain
  - Sockets stored in a map and never removed on disconnect
PASS/ACCEPT when:
  - Missed heartbeats terminate the socket within a bounded interval and subscriptions are freed
  - Framework default ping/pong (socket.io) with close handlers
  - Load balancer idle timeout plus app-level heartbeat
Exceptions:
  - Protocol-level keepalive provided by the server framework.
Full procedure and acceptance criteria: `qualityguard rules explain API-WSK-002`

## API-WSK-003 WebSocket message size and send-buffer limits
medium | conditional | fix risk moderate | autofix none | requires: websockets
Intent: A slow consumer or oversized frame can exhaust server memory.
Checks:
  - Verify max payload size is set and slow clients are dropped or throttled when buffers grow.
Mode: ai-assisted. Look in: Limits: maxPayload, max_size, maxMessageSize, MaxTextMessageSize, maxHttpBufferSize, read buffer limits | Send paths: ws.send in broadcast loops, bufferedAmount checks, socket.emit to many clients, write queues per connection
FAIL when:
  - No max payload set and default unlimited inbound size
  - Broadcast loop queues data for slow clients with no bufferedAmount check
PASS/ACCEPT when:
  - Max inbound size is set and slow consumers are dropped or throttled when buffers grow
  - Library default max payload documented in config
  - Trusted internal sockets with small fixed messages
Exceptions:
  - Trusted internal sockets with small fixed messages.
Full procedure and acceptance criteria: `qualityguard rules explain API-WSK-003`

## API-WSK-004 Client reconnect with resume semantics
medium | recommendation | fix risk moderate | autofix none | requires: websockets
Intent: Clients that reconnect without backoff or resume miss events and stampede the server.
Checks:
  - Check reconnection uses jittered backoff and a cursor or last-event ID to recover missed messages.
Mode: ai-assisted. Look in: Client reconnect code: reconnect, retry, onclose handlers, setTimeout reconnect loops, socket.io reconnectionDelay, reconnectionDelayMax, backoff options, web_socket_channel reconnect logic | Resume fields: lastEventId, last_event_id, cursor, since, sequence numbers on messages, snapshot-on-connect endpoints
FAIL when:
  - Client reconnects in a tight loop with no delay
  - Reconnect re-subscribes without a cursor so events during the gap are lost silently
PASS/ACCEPT when:
  - Reconnect uses jittered backoff and a cursor or snapshot recovers missed messages
  - Server-sent snapshot on reconnect that replaces missed history
  - Ephemeral presence indicators where missed updates are acceptable
Exceptions:
  - Ephemeral presence indicators.
Full procedure and acceptance criteria: `qualityguard rules explain API-WSK-004`

## API-WHK-001 Verify webhook signatures
high | conditional | fix risk moderate | autofix none | requires: httpServer, webhookReceiver
Intent: Unsigned webhook endpoints let anyone forge events such as payments or subscriptions.
Checks:
  - Verify the receiver checks an HMAC or signature over the raw body using constant-time comparison.
Mode: ai-assisted. Look in: Signature checks: crypto.createHmac, hmac.new, hmac.compare_digest, timingSafeEqual, constant_time_compare, X-Hub-Signature, Stripe-Signature, webhook.constructEvent, svix verify, X-Signature headers | Webhook routes: /webhook, /webhooks, /hooks, handlers for provider event payloads
FAIL when:
  - Webhook handler parses JSON and acts on it with no signature check
  - Signature compared with == or string equality
  - Signature computed over the parsed and re-serialized body
PASS/ACCEPT when:
  - Raw-body HMAC verification with constant-time comparison runs before processing
  - Invalid signatures return 401 or 400 with no effect
  - Provider SDK verification helper (constructEvent) called with the raw body
  - Signature verified in a gateway function that is in the repo
  - IP allowlist only, when documented as accepted risk
Exceptions:
  - Provider offers only IP allowlisting, documented as accepted risk.
Full procedure and acceptance criteria: `qualityguard rules explain API-WHK-001`

## API-WHK-002 Deduplicate webhook deliveries by event ID
high | conditional | fix risk moderate | autofix none | requires: httpServer, webhookReceiver
Intent: Providers retry deliveries, so the same event can arrive multiple times.
Checks:
  - Check events are recorded by unique event ID before side effects run.
Mode: ai-assisted. Look in: Event id fields: event.id, eventId, event_id, delivery id headers (X-GitHub-Delivery, Stripe event id, svix-id), processed_events or webhook_events tables | Unique constraints on event id columns and insert-then-process patterns
FAIL when:
  - Payment or order created on every delivery with no event id check
  - Event id read but never stored or compared
PASS/ACCEPT when:
  - Replayed events are detected by stored event id and produce no second effect
  - Unique constraint on provider event id inserted in the same transaction as the effect
  - Idempotent state set (status = paid) with no counters
Exceptions:
  - Handlers that only set state idempotently.
Full procedure and acceptance criteria: `qualityguard rules explain API-WHK-002`

## API-WHK-003 Acknowledge webhooks quickly and process asynchronously
medium | conditional | fix risk moderate | autofix none | requires: httpServer, webhookReceiver
Intent: Slow handlers cause provider timeouts and retry floods.
Checks:
  - Check the endpoint returns 2xx after verification and persistence, with heavy work queued.
Mode: ai-assisted. Look in: Webhook handlers: routes receiving provider events, handlers calling external APIs, email sends or heavy processing inside the request | Queue producers invoked from handlers: queue.add, sendMessage, publish, enqueue, Celery delay, Sidekiq perform_async
FAIL when:
  - Handler calls third-party APIs or sends email before returning 200
  - Handler performs multi-second database work inline
PASS/ACCEPT when:
  - Handler returns 2xx after verification and persistence with heavy work queued
  - Handler persists the event and returns 200 before enqueueing processing
  - Provider requires a synchronous result, documented
Exceptions:
  - Providers requiring synchronous results.
Full procedure and acceptance criteria: `qualityguard rules explain API-WHK-003`

## API-WHK-004 Webhook timestamp tolerance against replay
medium | recommendation | fix risk low | autofix none | requires: httpServer, webhookReceiver
Intent: Old captured requests should not be replayable indefinitely.
Checks:
  - Verify signed timestamps are checked within a tolerance window.
Mode: ai-assisted. Look in: Timestamp fields: t= in Stripe-Signature, svix-timestamp, X-Timestamp, timestamp header parsing, Date.now() comparisons with header values, abs(now - ts) | Tolerance constants: tolerance, toleranceSeconds, maxAge, 300 seconds or 5 minute windows
FAIL when:
  - Signed timestamp present in header but never compared with current time
  - Tolerance check uses a window of days or no window at all
PASS/ACCEPT when:
  - Deliveries outside a documented tolerance window are rejected
  - Provider SDK verification with default tolerance
  - Event-id deduplication that makes replays harmless
Exceptions:
  - Providers that sign no timestamp.
Full procedure and acceptance criteria: `qualityguard rules explain API-WHK-004`

## API-WHK-005 Outbound webhook retry, backoff and disabling
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Project sends outbound webhooks to customer or third-party endpoints
Intent: Sending webhooks needs bounded retries and protection from dead endpoints.
Checks:
  - Check delivery uses retries with backoff, per-endpoint timeouts, signing and automatic disabling after sustained failure.
Mode: ai-assisted. Look in: Outbound delivery code: fetch or axios POST to stored webhook URLs, webhook_endpoints or subscriptions tables, delivery workers, retry settings for deliveries | Signing and disabling: X-Signature on outgoing requests, failure counters on endpoints, disabled or active flags on subscriptions
FAIL when:
  - Single delivery attempt with no retry and no timeout
  - Outgoing webhook unsigned
  - Dead endpoints retried forever with no disabling
PASS/ACCEPT when:
  - Deliveries have per-endpoint timeouts, bounded backoff retries, signatures, and automatic disabling after sustained failure
  - Managed webhook delivery service that handles retries, signing and disabling
  - Fire-and-forget internal notifications where loss is accepted
Exceptions:
  - Fire-and-forget internal notifications.
Full procedure and acceptance criteria: `qualityguard rules explain API-WHK-005`
