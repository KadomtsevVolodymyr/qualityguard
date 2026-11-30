# privacy-pii-leakage-logging: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRV-LOG-001 No PII in application logs
high | conditional | fix risk moderate | autofix none | requires: structuredLogging
Intent: Logs spread widely and live long.
Checks:
  - Check log calls for emails, tokens, names, and payloads
Mode: ai-assisted. Look in: Logging calls: console.log, console.error, logger., logging., log.info, print(, debugPrint, Log.d, Log.i, NSLog, os_log, Timber | Error handlers and catch blocks that log request bodies, user objects or headers
FAIL when:
  - Log prints a full request body containing email or password fields
  - Authorization header or token value written to a log
PASS/ACCEPT when:
  - Logged fields are IDs or event names
  - Sensitive keys masked by a shared logger formatter
  - Logs record opaque user IDs and event names only
  - Logger configured with a field allowlist or masking formatter
  - Dedicated security audit log with restricted access and a documented purpose
Runtime check: Submit a login and a profile update using a test email and a test token; search captured log output for those values.
Exceptions:
  - Security audit logs with controlled access
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-001`

## PRV-LOG-002 Crash reports and analytics events scrubbed of PII
medium | conditional | fix risk moderate | autofix none | requires: analyticsSdk
Intent: Third-party crash tools can collect user identifiers.
Checks:
  - Check user context and event properties for PII
Mode: ai-assisted. Look in: Crash and analytics SDK initialisation: Sentry, sentry_flutter, Crashlytics, FirebaseCrashlytics, bugsnag, Datadog, Instabug | User context calls: setUser, identify(, setContext, setUserId, setTag | Scrubbing hooks: beforeSend, beforeBreadcrumb, scrubber
FAIL when:
  - setUser or identify called with email or name
  - Breadcrumbs capture form field values and no scrubber exists
PASS/ACCEPT when:
  - Only opaque IDs attached to user context
  - Scrubber applied before events are sent
  - beforeSend hook that removes personal properties before upload
  - Only pseudonymous user IDs attached to events
  - Opt-in diagnostics with the same scrubbing applied
Runtime check: Enter a test email in a form, trigger a test crash and an analytics event, then inspect the outgoing payload for that address.
Exceptions:
  - Opt-in diagnostics
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-002`

## PRV-LOG-003 Personal data not placed in URLs
medium | conditional | fix risk moderate | autofix none | requires: none
Intent: URLs appear in logs and analytics.
Checks:
  - Check emails and identifiers in paths and queries
Mode: ai-assisted. Look in: Route definitions: router, routes, app.get, app.post, @Get, path(, go_router, Navigator.pushNamed, Link href | URL builders with query parameters: URLSearchParams, searchParams, ?email=, &token=, ?phone=
FAIL when:
  - Email address in a URL path or query string
  - Password reset or session token passed as a query parameter
PASS/ACCEPT when:
  - Personal data travels in request bodies
  - Only opaque IDs appear in URLs
  - Opaque random resource IDs in paths
  - Personal data sent in JSON bodies or headers
Runtime check: Complete a flow with a test account and check browser history and server access logs for email or token values.
Exceptions:
  - Non-personal IDs
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-003`

## PRV-LOG-004 Session replay and screenshot capture mask sensitive input
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App records user sessions with a session replay or screen recording SDK
Intent: Replay tools can record passwords and card data.
Checks:
  - Check masking configuration
Mode: ai-assisted. Look in: Replay SDK initialisation: sessionReplay, Hotjar, FullStory, LogRocket, Smartlook, rrweb, Clarity, Sentry replay, Datadog sessionReplay | Masking configuration: maskAllInputs, maskAllText, maskTextInputs, data-private, data-sentry-mask, privacy options
FAIL when:
  - Replay enabled with input masking off
  - Password or payment screen not excluded from recording
PASS/ACCEPT when:
  - Inputs masked by default
  - Sensitive screens excluded from recording
  - Mask-all default with an explicit allowlist of non-sensitive screens
  - Replay SDK disabled in production builds
Runtime check: On a test build, enter a test card number and password on the sensitive screens and confirm the replay shows masked values.
Exceptions:
  - Internal testing
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-004`

## PRV-LOG-005 Push notification payloads avoid sensitive content
medium | recommendation | fix risk moderate | autofix none | requires: pushNotifications
Intent: Payloads show on lock screens and traverse vendors.
Checks:
  - Check notification text and data payload
Mode: ai-assisted. Look in: Push send code: sendEachForMulticast, messaging().send, FirebaseMessaging, APNs aps alert, OneSignal, notification body or title templates | Client display handlers: onMessage, notification.body, UNMutableNotificationContent, flutter_local_notifications show
FAIL when:
  - Push body contains message text or an account balance
  - Data payload includes personal fields not needed to route the notification
PASS/ACCEPT when:
  - Alert text is generic
  - Sensitive content fetched through an authenticated API after the app opens
  - Generic alert text with details fetched after app open
  - Detailed previews that are governed by the user's OS preview setting
Runtime check: Send a test notification and inspect the APNs or FCM payload and the lock-screen text for personal details.
Exceptions:
  - Non-sensitive alerts
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-005`

## PRV-LOG-006 Sensitive data encrypted at rest on servers
medium | recommendation | fix risk moderate | autofix none | requires: none | confirm: Backend stores sensitive personal data
Intent: Encryption at rest limits exposure from stolen disks or backups.
Checks:
  - Check database, storage, backup encryption and key management
Mode: ai-assisted. Look in: Infrastructure definitions: *.tf, cloudformation or *.yaml with AWS::RDS, docker-compose.yml, helm values, prisma or ORM datasource config | Encryption settings: storage_encrypted, encrypted: true, kms_key_id, SSE, encryption_at_rest, backup encryption
FAIL when:
  - Database or bucket definition with encryption disabled
  - No encryption configuration anywhere and no evidence of provider default
PASS/ACCEPT when:
  - Encryption enabled with managed keys in config
  - Provider default encryption confirmed in config comments or documentation
  - Provider default encryption evidenced in config or documented for the service version
  - Customer-managed KMS keys referenced in config
Human evidence needed: Cloud console or provider settings showing encryption enabled on databases, object storage and backups, and the key policy used.
Exceptions:
  - Low sensitivity
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-006`

## PRV-LOG-007 Support and admin tools mask personal data
low | recommendation | fix risk low | autofix none | requires: none | confirm: Project has staff-facing admin or support tooling
Intent: Least exposure for staff.
Checks:
  - Check masking and access logging
Mode: ai-assisted. Look in: Admin or support routes: /admin, /support, /internal, /backoffice, impersonate, staff | Admin UI rendering user records: UserDetail, CustomerView, user search results, admin tables
FAIL when:
  - Support screen shows full email and phone with no masking and no access record
  - Reveal action has no audit logging
PASS/ACCEPT when:
  - Default masking present and reveal is audited
  - Access events recorded with actor and target user
  - Masked values with an explicit reveal that writes an access audit entry
  - Full view limited to documented support roles with audit logging
Runtime check: Log in as a support role, open a user record, reveal a masked field, and confirm an audit entry is written.
Exceptions:
  - Roles needing full
Full procedure and acceptance criteria: `qualityguard rules explain PRV-LOG-007`
