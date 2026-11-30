# pay-webhooks-server-verification: rule instructions

Generated from the rule registry. Do not edit by hand.

## PAY-WHK-001 Webhook signature verified
critical | conditional | fix risk high | autofix none | requires: webhookReceiver
Intent: Reject forged events.
Checks:
  - Check webhook handlers verify provider signatures against the raw body.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | constructEvent, Stripe-Signature, stripe.webhooks, X-Hub-Signature, signing secret, webhook_secret, hmac verify | webhook route handlers: app.post, @router.post, @PostMapping, route files containing 'webhook' | express.raw or raw body middleware registration on webhook routes
FAIL when:
  - Handler parses the JSON body and acts on the event with no signature check
  - Signature is compared against a re-serialized JSON body instead of the raw bytes
PASS/ACCEPT when:
  - Signature is verified against raw bytes with a secret from configuration, and invalid requests return 400 or 401 before any write
  - Provider SDK verification (constructEvent or equivalent) run by shared middleware attached to the webhook route
  - Signature verification performed by an API gateway that rejects unsigned requests before they reach the application
Runtime check: POST a well-formed event body with a missing and with an incorrect signature header to the webhook endpoint; confirm a 4xx response and no change in database or provider-state records.
Exceptions:
  - Internal-network-only test stubs.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-001`

## PAY-WHK-002 Webhook handler idempotent
critical | conditional | fix risk high | autofix none | requires: webhookReceiver
Intent: Safely handle redelivery.
Checks:
  - Check event IDs are recorded and duplicates skipped.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,sql} | event.id, evt_, event_id, processed_events, webhook_events, idempotency | unique index or constraint on event id, ON CONFLICT DO NOTHING, upsert on event id | side effects inside handlers: emails, credits, entitlement grants, counters
FAIL when:
  - Handler increments a balance, sends an email or creates a record on every delivery with no stored event id
  - No unique key or existence check on the event id
PASS/ACCEPT when:
  - Event id is recorded under a unique constraint and a duplicate short-circuits before side effects
  - Writes that are naturally idempotent, such as setting a status keyed on the provider object id
  - Handlers that re-fetch the object from the provider and write the same final state
Runtime check: Deliver the same signed event twice; confirm exactly one state change and one side effect occur.
Exceptions:
  - Handlers whose effects are naturally idempotent writes.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-002`

## PAY-WHK-003 Webhook acknowledges quickly
medium | recommendation | fix risk low | autofix none | requires: webhookReceiver
Intent: Avoid provider retries from slow handlers.
Checks:
  - Check handlers return success quickly and process heavy work asynchronously.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | webhook handler bodies: await, synchronous HTTP calls, PDF or report generation | queue or job enqueue calls: bullmq, celery delay, Sidekiq perform_async, BackgroundTasks, SQS send | response statements that return 200 or 2xx
FAIL when:
  - Handler calls several external APIs or generates documents before it returns
  - Response is sent only after a slow report or email is complete
PASS/ACCEPT when:
  - Handler verifies, stores the event, enqueues follow-up work and returns 2xx immediately
  - Handlers that perform one fast database write before responding
  - Synchronous work that is measured well within the provider's timeout
Exceptions:
  - Trivial handlers.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-003`

## PAY-WHK-004 Out-of-order events tolerated
high | conditional | fix risk moderate | autofix none | requires: webhookReceiver
Intent: Avoid stale state overwriting new.
Checks:
  - Check handlers use event timestamps or fetch latest object state.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | event.created, created, event.data.object, version, sequence, updated_at, lastEventAt | retrieve calls after a webhook: subscriptions.retrieve, payment_intents.retrieve, provider get-object APIs | status assignments in webhook handlers
FAIL when:
  - Status is written from the event payload unconditionally
  - No timestamp or version comparison and no re-fetch of the object
PASS/ACCEPT when:
  - Handler re-fetches the object or compares event created time or version before writing state
  - Provider guarantees documented by the project as in-order for this event type
  - Handlers that only insert new records and never overwrite a status
Runtime check: Deliver an older event for an object after a newer event has been processed; confirm the stored status does not regress.
Exceptions:
  - Providers guaranteeing ordering.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-004`

## PAY-WHK-005 Webhook secrets stored securely
high | conditional | fix risk moderate | autofix none | requires: webhookReceiver
Intent: Avoid secret leakage.
Checks:
  - Check signing secrets are loaded from secrets management, not source.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,json,yaml,yml,env,toml,properties} | whsec_, webhook_secret, WEBHOOK_SECRET, STRIPE_WEBHOOK_SECRET, signing_secret | process.env, os.environ, getenv, secret manager client calls | .env files, CI workflow files and config committed to the repository
FAIL when:
  - A live webhook signing secret literal is committed in source, config or a tracked .env file
  - The secret is written to logs or returned in an API response
PASS/ACCEPT when:
  - Secret is read from an environment variable or secret manager and no real value is in the repository
  - Obvious placeholder values in test fixtures, such as whsec_test_placeholder
  - Secrets injected at deploy time from a managed secret store
Exceptions:
  - Test-mode placeholders.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-005`

## PAY-WHK-006 API payment requests carry idempotency key
high | conditional | fix risk moderate | autofix none | requires: paymentProvider
Intent: Prevent duplicate charges on retry.
Checks:
  - Check charge and refund creation sends idempotency keys.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | idempotencyKey, Idempotency-Key, idempotency_key, requestOptions, idempotency options | charge, payment intent, refund and transfer create calls: paymentIntents.create, charges.create, refunds.create, checkout.sessions.create | uuid or random generator calls placed next to create calls
FAIL when:
  - Charge or refund creation has no idempotency key
  - Key is a random value generated on every attempt
PASS/ACCEPT when:
  - Each create call sends a deterministic key tied to the order or payment attempt
  - SDK wrapper that derives a deterministic key from the order or attempt id
  - Read-only retrieve or list calls
Runtime check: Retry the same checkout request with a network error injected after the provider call returns; confirm only one charge or refund exists.
Exceptions:
  - Read-only calls.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-006`

## PAY-WHK-007 Amount calculated server-side
critical | conditional | fix risk high | autofix none | requires: paymentProvider
Intent: Prevent price tampering.
Checks:
  - Check charge amounts derive from server catalog, not client-supplied values.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,dart,swift} | amount, unit_amount, amount_cents, total, price_id, priceId, line_items | req.body.amount, request.json amount, request.query amount, params amount | checkout.sessions.create, paymentIntents.create, charges.create calls
FAIL when:
  - Charge amount is read from the request body and passed to the provider
  - Client-supplied price id is used without a check against the server catalog
PASS/ACCEPT when:
  - Server resolves the price from its catalog by product id and ignores or validates any client amount
  - Donation flow where the user picks an amount that the server validates against min and max limits
  - Client sends a product id and the server resolves the price
Runtime check: Submit a checkout request with a modified amount or price id; confirm the created session uses the catalog price or the request is rejected.
Exceptions:
  - Donation flows with user-chosen amounts validated by limits.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-007`

## PAY-WHK-008 Payment failure states reconciled
low | recommendation | fix risk low | autofix none | requires: webhookReceiver
Intent: Avoid ghost entitlements.
Checks:
  - Check failed and refunded events revoke or adjust access.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs} | charge.refunded, charge.failed, payment_intent.payment_failed, invoice.payment_failed, refund.created, dispute.created | switch or if-chains over event.type in webhook handlers | entitlement revoke, downgrade, order status update functions
FAIL when:
  - Only success events are handled and refund or failure events fall through to a no-op default
  - Access remains granted after a refund event for the same order
PASS/ACCEPT when:
  - Refund, failure and dispute events revoke or adjust entitlement and record the new status
  - Non-refundable goods where refunds do not change access (per exceptions)
  - Access that is re-read from current provider subscription status instead of event handling
Exceptions:
  - Non-refundable goods.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-008`

## PAY-WHK-009 Webhook event logging without card data
medium | recommendation | fix risk low | autofix none | requires: webhookReceiver
Intent: Keep audit trail without PII exposure.
Checks:
  - Check logs omit PAN, CVC and full payloads.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,dart,swift} | console.log(event, logger.info(body, print(payload, log.* with req.body or event | JSON.stringify(event), json.dumps(payload), toJSON on webhook objects | card, last4, cvc, cvv, pan, payment_method_details, card_number
FAIL when:
  - Full webhook payload or raw request body is logged in production code
  - Log output includes card number, CVC or payment method card details
PASS/ACCEPT when:
  - Logs record event id, event type and processing outcome, with no card or full payload fields
  - Structured log lines with event id, type and processing status only
  - Encrypted audit store with restricted access, as documented in exceptions
Exceptions:
  - Encrypted audit stores with restricted access.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-009`

## PAY-WHK-010 Test and live keys separated
high | conditional | fix risk moderate | autofix none | requires: paymentProvider
Intent: Prevent test data in production.
Checks:
  - Check environments use separate keys and endpoints per build type.
Mode: ai-assisted. Look in: **/*.{ts,js,py,go,rb,php,java,kt,cs,dart,swift,json,yaml,yml,env,toml,plist,xcconfig,gradle} | sk_live_, pk_live_, rk_live_, sk_test_, pk_test_, rk_test_ | STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, PAYMENT_API_KEY and similar variables | build flavors, build types, NODE_ENV or environment config selection | .env.production and similar committed files
FAIL when:
  - A live secret key literal is in source or a committed env file
  - A production build reads a test key or test webhook secret
PASS/ACCEPT when:
  - Keys are loaded per environment from configuration or a secret store, and test and live values differ
  - Sandbox-only project with a single documented test environment
  - Keys injected per environment at deploy time from a secret store
Exceptions:
  - Single-environment sandbox projects.
Full procedure and acceptance criteria: `qualityguard rules explain PAY-WHK-010`
