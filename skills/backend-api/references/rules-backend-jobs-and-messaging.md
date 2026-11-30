# backend-jobs-and-messaging: rule instructions

Generated from the rule registry. Do not edit by hand.

## BE-JOB-001 Idempotent background job handlers
high | conditional | fix risk moderate | autofix none | requires: backgroundJobs
Intent: Queues deliver at least once, so a handler run twice must not duplicate effects.
Checks:
  - Verify job handlers dedupe by a job or business key or are naturally idempotent.
Mode: ai-assisted. Look in: Queue consumers and job handlers: BullMQ Worker/process, Celery @task, Sidekiq perform, SQS/Pub-Sub/RabbitMQ consumers, Hangfire jobs, WorkManager workers, @Scheduled methods | Dedupe mechanisms: job_id, idempotency_key, processed_jobs table, unique constraints, SETNX keys
FAIL when:
  - Handler sends an email, charges a payment or inserts a row on each run with no key check
  - Replaying the same job message creates a second record or external call
PASS/ACCEPT when:
  - Effect is guarded by a unique key or processed-job check
  - Replaying a job leaves the final state unchanged
  - Dedupe by job id stored in a processed-jobs table inside the same transaction as the effect
  - Upsert keyed by a business identifier
  - Transactional outbox with consumer-side dedupe
Exceptions:
  - Exactly-once guarantees provided by a transactional outbox with consumer dedupe.
Full procedure and acceptance criteria: `qualityguard rules explain BE-JOB-001`

## BE-JOB-002 Dead-letter handling for failing jobs
medium | conditional | fix risk moderate | autofix none | requires: backgroundJobs
Intent: Poison messages that fail forever block queues or are silently lost.
Checks:
  - Check that queues define a maximum delivery count and a dead-letter destination that is monitored.
Mode: ai-assisted. Look in: Queue configuration: maxRetries, attempts, max_retries, maxReceiveCount, redrive policy, deadLetterQueue, dead_letter, dlq, retry_policy in queue or worker setup | Infrastructure definitions for queues: Terraform aws_sqs_queue redrive_policy, Pub/Sub dead letter topic, serverless.yml queue settings
FAIL when:
  - Retry loop with no attempt limit on a queue consumer
  - No dead-letter destination configured for a queue that carries business data
  - Dead-letter queue exists but has no alarm or consumer
PASS/ACCEPT when:
  - Max attempts is finite and failing messages move to a DLQ
  - A DLQ alert or dashboard exists in the repo or infrastructure code
  - Managed queue redrive policy defined in infrastructure code with a DLQ alarm
  - Fire-and-forget telemetry jobs where loss is documented as acceptable
Exceptions:
  - Fire-and-forget telemetry jobs where loss is acceptable.
Full procedure and acceptance criteria: `qualityguard rules explain BE-JOB-002`

## BE-JOB-003 Job locks and visibility timeouts exceed runtime
medium | conditional | fix risk moderate | autofix none | requires: backgroundJobs
Intent: A lock or visibility timeout shorter than the job runtime causes concurrent duplicate execution.
Checks:
  - Compare configured lease or visibility timeouts with the longest observed job duration and check lease renewal.
Mode: ai-assisted. Look in: Lock and lease settings: visibilityTimeout, VisibilityTimeout, lockDuration, lock_timeout, lease, ttl on lock keys, SET NX PX, Redlock, advisory locks, job timeout options | Long-running job code: loops over large data, external calls with long waits, batch processing functions
FAIL when:
  - Visibility timeout or lock TTL shorter than a job that processes unbounded data or waits on slow external calls
  - Lock acquired with a fixed TTL and no renewal inside a long loop
PASS/ACCEPT when:
  - Timeout exceeds the longest job duration with margin, or renewal runs during the job
  - Job runtime bounds are documented next to the timeout setting
  - Worker framework that extends the lease automatically while alive (for example heartbeat renewal)
  - Jobs with a hard, documented duration far below the timeout
Exceptions:
  - Jobs guaranteed to finish in seconds.
Full procedure and acceptance criteria: `qualityguard rules explain BE-JOB-003`

## BE-MSG-001 Consumer tolerance for duplicate and out-of-order events
high | conditional | fix risk moderate | autofix none | requires: none | confirm: Project consumes events or messages from a broker, queue or stream (Kafka, RabbitMQ, SNS/SQS, Pub/Sub, EventBridge, Redis streams or similar)
Intent: Event brokers can redeliver and reorder messages, which corrupts state if assumed otherwise.
Checks:
  - Check consumers handle duplicates and use sequence numbers or timestamps when ordering matters.
Mode: ai-assisted. Look in: Consumer handlers: @KafkaListener, consumer.run, subscribe callbacks, channel.consume, @SqsListener, Pub/Sub subscription callbacks, EventBridge rule targets | Dedupe and ordering: event_id, message_id, inbox, processed_events, sequence, version, seq_no, timestamp comparisons
FAIL when:
  - Consumer applies a counter increment or insert per message with no message id check
  - Out-of-order update overwrites newer state with an older event
  - State is derived from event arrival order with no sequence check
PASS/ACCEPT when:
  - Replaying a message or delivering two out of order yields the same final state
  - Version or sequence guard rejects stale events
  - Inbox table keyed by event id with insert-before-apply in one transaction
  - Idempotent upsert with a version guard
  - Single-partition stream with documented strict ordering and upstream dedupe
Exceptions:
  - Single-partition streams with documented strict ordering and dedupe upstream.
Full procedure and acceptance criteria: `qualityguard rules explain BE-MSG-001`

## DB-TXN-002 No network calls inside open transactions
medium | conditional | fix risk moderate | autofix none | requires: sqlDatabase
Intent: Waiting on remote services while holding locks causes contention and deadlocks.
Checks:
  - Check transaction scopes do not call HTTP APIs, queues or sleeps.
Mode: ai-assisted. Look in: Transaction scopes: transaction blocks, BEGIN/COMMIT regions, $transaction callbacks, withTransaction callbacks, @Transactional methods | Network and sleep calls: fetch, axios, http.request, requests., sendMessage, publish, queue.add, sleep, setTimeout, time.sleep inside those blocks
FAIL when:
  - HTTP call to a payment API inside a $transaction callback
  - Queue publish inside a transaction before commit
PASS/ACCEPT when:
  - Transaction scopes contain only database work and are short
  - Outbox record written in the transaction and published after commit
  - Same-database stored procedure
Exceptions:
  - Same-database stored procedures.
Full procedure and acceptance criteria: `qualityguard rules explain DB-TXN-002`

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

## CST-TRG-001 Serverless triggers cannot re-invoke themselves in a loop
high | recommendation | fix risk low | autofix none | requires: backendAsAService | confirm: Serverless functions or database triggers write back to the collection or bucket that triggers them
Intent: A trigger that writes to its own source produces an invocation loop that multiplies cost and load.
Checks:
  - Find functions triggered on document write, storage upload or table change
  - Check whether the function writes to the same path, collection or bucket that triggers it
  - Check a guard exists such as a field comparison, an idempotency check or a separate output location
Mode: ai-assisted. Look in: "**/*.{ts,js,py,go,dart}" | Identifiers: onDocumentWritten, onDocumentUpdated, onObjectFinalized, onCreate, onUpdate, Firestore triggers, Cloud Functions, @OnChange, pg_notify, after insert trigger
FAIL when:
  - onDocumentUpdated writes an updatedAt field on every update, which triggers the same function again forever
  - Storage trigger writes a thumbnail into the same bucket path that triggers it
PASS/ACCEPT when:
  - Triggers write to separate outputs or are guarded against re-entry
  - Output to a derived collection
  - Guard comparing before and after values
Exceptions:
  - Triggers with a documented termination condition tested in staging
Full procedure and acceptance criteria: `qualityguard rules explain CST-TRG-001`
