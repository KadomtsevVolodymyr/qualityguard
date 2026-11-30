# security-webhooks-integrity: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-WHK-001 Webhook signatures verified
high | conditional | fix risk moderate | autofix none | requires: webhookReceiver
Intent: Unsigned webhook endpoints can be forged to trigger payments, entitlements, or data changes.
Checks:
  - Check HMAC or provider signature verification before processing
  - Verify constant-time comparison
Mode: ai-assisted. Look in: Webhook route handlers: /webhook, /webhooks, /hooks, /stripe, /github, /callback routes receiving POST bodies | Signature headers: Stripe-Signature, X-Hub-Signature-256, X-Signature, Svix-Signature, X-Shopify-Hmac-Sha256, Twilio X-Twilio-Signature | Verification calls: constructEvent, verify, hmac.compare_digest, crypto.timingSafeEqual, MessageDigest.isEqual
FAIL when:
  - Webhook handler parses JSON and acts with no signature check
  - Comparison with == instead of constant-time compare
  - Signature checked after side effects
PASS/ACCEPT when:
  - HMAC over raw body verified with constant-time compare before processing
  - Invalid signature returns 401 or 400 with no side effects
  - Provider SDK constructEvent that verifies the signature
  - Gateway that verifies the signature and forwards only verified requests
Exceptions:
  - Providers that offer only IP allowlisting, with controls documented
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WHK-001`

## SEC-WHK-002 Webhook replay protection
medium | conditional | fix risk moderate | autofix none | requires: webhookReceiver
Intent: Captured valid webhooks can be resent without timestamp or event tracking.
Checks:
  - Check timestamp tolerance and event ID deduplication
  - Verify idempotent handling
Mode: ai-assisted. Look in: Webhook handlers and their timestamp fields: t= in Stripe-Signature, timestamp headers, event id, delivery id fields | Event storage: processed_events tables, unique constraints on provider event id, Redis SETNX keys for event ids | Provider SDK timestamp tolerance options
FAIL when:
  - Valid signature accepted for an arbitrary old timestamp
  - Event processed again on repeated delivery with no event ID record
PASS/ACCEPT when:
  - Timestamp tolerance enforced before processing
  - Processed event IDs stored with uniqueness constraint
  - Provider SDK that enforces timestamp tolerance by default in the pinned version
  - Idempotent handler that makes replays produce no new effects
  - Webhook handler whose side effect is idempotent (sets an absolute state) and cannot regress newer state, so a replay causes no harm
Exceptions:
  - Events that are naturally idempotent
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WHK-002`

## SEC-WHK-003 Webhook verification uses raw request body
medium | conditional | fix risk moderate | autofix none | requires: webhookReceiver
Intent: Parsing or re-serializing JSON before verification breaks signatures and invites bypasses.
Checks:
  - Check body-parser order so raw bytes are available
  - Look for verification over reserialized objects
Mode: ai-assisted. Look in: Body parser configuration: express.json applied globally before webhook route, bodyParser ordering, express.raw on webhook routes, Flask request.get_data, Rails skip_before_action for webhook endpoints | Verification code that receives a parsed object instead of bytes: JSON.stringify(req.body), json.dumps(request.json), re-serialized payloads | Helpers such as constructEvent that require the raw string or buffer
FAIL when:
  - Verification computed over JSON.stringify(req.body)
  - Global JSON body parser runs before the raw handler, so raw bytes are lost
PASS/ACCEPT when:
  - Raw body used for signature verification
  - Parsed body used only after verification
  - express.raw on the webhook route followed by constructEvent
  - Signature computed over raw bytes captured before parsing
Exceptions:
  - Providers signing canonical fields documented by vendor
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WHK-003`

## SEC-WHK-004 Webhook secrets stored securely and rotatable
medium | recommendation | fix risk moderate | autofix none | requires: webhookReceiver
Intent: Shared signing secrets are credentials and need rotation capability.
Checks:
  - Check secret source and support for multiple active secrets
  - Verify per-endpoint secrets
Mode: ai-assisted. Look in: Webhook secret config: WEBHOOK_SECRET, STRIPE_WEBHOOK_SECRET, signing secret env names, secrets in database columns for endpoint secrets | Secret rotation code: multiple secrets accepted in verification, versioned secret lists, rotation endpoints | Hardcoded secret literals in source or test config
FAIL when:
  - Webhook secret literal in source
  - Secret rotation requires a code change or downtime with no overlap
PASS/ACCEPT when:
  - Secret read from secret store and rotated with overlap
  - Per-endpoint secrets stored securely
  - Provider dashboard managing rotation with secret read from environment
  - Single secret rotated with a documented maintenance window if the provider supports only one
Exceptions:
  - Single short-lived test endpoints
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WHK-004`

## SEC-WHK-005 Webhook handlers respond quickly and fail safely
low | recommendation | fix risk low | autofix none | requires: webhookReceiver
Intent: Slow handlers cause retries and duplicates; errors must not leak details.
Checks:
  - Check work is queued after acknowledgment
  - Verify no internal error details are returned
Mode: ai-assisted. Look in: Webhook handlers that run business logic synchronously before returning a response | Queue or job enqueue calls after verification: Sidekiq, Celery, BullMQ, SQS send, Pub/Sub publish, background jobs | Error response bodies in webhook handlers and global error handlers
FAIL when:
  - Handler calls third-party API and waits before returning 200
  - Error response body includes exception message or stack
PASS/ACCEPT when:
  - Event persisted or queued before the response
  - Errors return generic body and are logged
  - Synchronous work that is fast and bounded and fits the provider timeout
  - Queue-based ingestion with a fast acknowledgment
Exceptions:
  - Lightweight synchronous handlers
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WHK-005`

## SEC-WHK-006 Outgoing webhooks sign payloads
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: Receivers need a way to authenticate your callbacks.
Checks:
  - Check outgoing requests include timestamped signatures
  - Verify secret per subscriber
Mode: ai-assisted. Look in: Outgoing webhook senders: outbound POST to customer URLs, delivery workers, webhook dispatch services, HTTP calls using subscriber endpoints | Signature generation: HMAC with subscriber secret, X-Signature headers, timestamp header fields | Subscriber secret storage and documentation files describing webhook verification
FAIL when:
  - Outgoing POST with no signature header
  - One shared secret across all subscribers with no rotation path
  - No documentation of verification for receivers
PASS/ACCEPT when:
  - HMAC signature and timestamp on every delivery
  - Per-subscriber secret stored securely
  - Signing performed by a gateway or delivery service with the same guarantees
  - Standard signing scheme from a webhook library such as Svix
Exceptions:
  - Internal callbacks over mutual TLS
Full procedure and acceptance criteria: `qualityguard rules explain SEC-WHK-006`
