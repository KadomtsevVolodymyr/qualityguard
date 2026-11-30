# privacy-user-data-lifecycle: rule instructions

Generated from the rule registry. Do not edit by hand.

## PRV-RTN-001 In-app account deletion offered
high | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: The product stores personal data about end users and offers account creation to them
Intent: Store policies and privacy law require users to delete accounts.
Checks:
  - Check account deletion path inside the app and web link
Mode: runtime. Look in: Settings or account screens: deleteAccount, delete_account, DeleteAccount, removeAccount, close account, Delete my account | Backend routes: DELETE /users, DELETE /account, deleteUser, account.destroy, deleteMe
FAIL when:
  - Accounts can be created in the app with no deletion path in the app or a linked web page
  - Delete button present but calls no backend endpoint
PASS/ACCEPT when:
  - Signed-in user starts deletion from settings and it calls a backend endpoint
  - Deletion status or timeframe shown to the user
  - Deletion through a web page linked from the app when the app directs users there
  - In-app deletion request handled by support with a stated timeframe
Runtime check: Sign in with a test account, start account deletion from the app, then confirm the request reaches the backend and the account can no longer sign in.
Exceptions:
  - Apps without account creation
Full procedure and acceptance criteria: `qualityguard rules explain PRV-RTN-001`

## PRV-RTN-002 Deletion removes or anonymises data across systems
high | conditional | fix risk moderate | autofix none | requires: userAuthentication
Intent: Soft delete flags leave data lingering in replicas and third parties.
Checks:
  - Check cascade across DB, files, search, analytics, and processors
Mode: ai-assisted. Look in: Deletion handlers and jobs: deleteUser, purgeUser, anonymize, deletion job, onDelete cascade, ON DELETE CASCADE, deleted_at, is_deleted | Processor and store calls on deletion: storage delete, search index remove, analytics delete, SDK user delete
FAIL when:
  - Deletion sets deleted_at and no purge job exists
  - Files, search index or analytics store keep the user's data after deletion
PASS/ACCEPT when:
  - Deletion cascades to every store holding personal data
  - Scheduled purge removes soft-deleted records
  - Hard delete or irreversible anonymisation across all stores
  - Soft delete followed by a scheduled purge job with a documented window
Runtime check: Delete a test account, then search the database, object storage, search index and analytics export for its identifier and email.
Exceptions:
  - Records retained by legal obligation
Full procedure and acceptance criteria: `qualityguard rules explain PRV-RTN-002`

## PRV-RTN-003 Retention periods defined and enforced
medium | recommendation | fix risk moderate | autofix none | requires: none | confirm: Project stores personal data in accounts, logs, sessions or analytics
Intent: Indefinite storage increases risk.
Checks:
  - Check TTLs and purge jobs for logs, sessions, and inactive accounts
Mode: ai-assisted. Look in: TTL and expiry fields: expires_at, ttl, expireAfterSeconds, retention_days, purge, cleanup, deleteOlderThan | Scheduled jobs: cron, schedule, @Scheduled, celery beat, cron.yaml, pg_cron, lifecycle rules
FAIL when:
  - Session or log tables grow with no TTL or purge job
  - No retention period defined for any personal data store
PASS/ACCEPT when:
  - Retention schedule exists and matches configuration
  - Purge jobs or TTLs present and scheduled
  - Log or warehouse vendor retention configured and documented
  - TTL indexes on session collections
Exceptions:
  - Legal holds
Full procedure and acceptance criteria: `qualityguard rules explain PRV-RTN-003`

## PRV-RTN-004 Data export available to users
medium | conditional | fix risk moderate | autofix none | requires: userAuthentication
Intent: Access and portability rights need a practical mechanism.
Checks:
  - Check export feature or support process
Mode: ai-assisted. Look in: Export features: exportData, export_user_data, DataExport, download my data, /export, /account/export, data takeout | Support workflows: data request, subject access request, DSAR, data export
FAIL when:
  - No export feature and no documented support process
  - Export omits major stores of personal data
PASS/ACCEPT when:
  - Self-service export returns personal data in a common format
  - Documented support process with a stated timeframe
  - Self-service export in JSON or CSV
  - Documented support process that returns a machine-readable copy
Runtime check: Sign in with a test account, request a data export, and confirm the file contains that account's profile data.
Exceptions:
  - Non-covered regions
Full procedure and acceptance criteria: `qualityguard rules explain PRV-RTN-004`

## PRV-RTN-005 Backups and logs have deletion handling
low | recommendation | fix risk low | autofix none | requires: none | confirm: Project keeps backups or logs that contain personal data
Intent: Deleted data resurrected from backups or lingering in logs defeats erasure.
Checks:
  - Check backup retention and restore re-deletion procedures
Mode: manual. Look in: Backup configuration: backup, snapshot, backup_retention_period, pitr, point_in_time_recovery, lifecycle rules in IaC | Restore runbooks: restore, runbook, disaster recovery, DR docs
FAIL when:
  - Backups retained with no expiry and no re-deletion step on restore
PASS/ACCEPT when:
  - Backup expiry defined and restore runbook re-applies deletions
  - Short backup windows that expire automatically
  - Restore runbook that replays deletion requests before service resumes
Human evidence needed: Provider console showing backup retention period and snapshot lifecycle, plus the restore runbook with its deletion re-application step.
Exceptions:
  - Short backup windows
Full procedure and acceptance criteria: `qualityguard rules explain PRV-RTN-005`

## PRV-RTN-006 Subscription and purchase data handled on deletion
low | recommendation | fix risk low | autofix none | requires: none | confirm: App sells subscriptions or in-app purchases
Intent: Users should be warned about active subscriptions at deletion.
Checks:
  - Check deletion UX mentions subscriptions and legal retention
Mode: ai-assisted. Look in: Account deletion UI: deleteAccount, DeleteAccount screen, delete confirmation dialog strings | Purchase records: subscriptions, purchases, receipts, entitlements tables or collections
FAIL when:
  - Deletion proceeds with no mention of active subscriptions
  - Purchase records deleted in full where a retention duty is documented
PASS/ACCEPT when:
  - Warning shown before deletion about active subscriptions
  - Retained purchase records limited and documented
  - Deletion warning stating that subscriptions must be cancelled in the store account
  - Purchase records retained for a documented legal or accounting duty
Runtime check: Start account deletion on a test account with an active test subscription and confirm the warning is shown before the final confirmation.
Exceptions:
  - Free apps
Full procedure and acceptance criteria: `qualityguard rules explain PRV-RTN-006`

## DLC-EXP-001 Data export includes all user-owned data from every store
medium | conditional | fix risk moderate | autofix none | requires: userAuthentication | confirm: The app offers a data export, or a data access request process
Intent: A user export that covers only the main database omits data held in files, caches, analytics or third-party services the app controls.
Checks:
  - Find the export function or endpoint and list the data types it includes
  - Compare against the stores that hold user-owned data: primary database, uploaded files, messages, derived records and sync stores
  - Check the export is generated for the authenticated user only and is complete for their own records
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js,py,go,rb,php}" | Identifiers: export, exportData, downloadMyData, data-export, dataRequest, gdpr, portability, takeout
FAIL when:
  - Export zips profile JSON but skips uploaded documents stored in object storage
  - Export omits messages sent by the user, which are stored in a separate table
PASS/ACCEPT when:
  - Export covers every user-owned store, or documented exclusions exist
  - Export via a documented registry
  - Data stores excluded with a privacy notice
Exceptions:
  - Apps that hold no user-owned data beyond an anonymous session
Full procedure and acceptance criteria: `qualityguard rules explain DLC-EXP-001`
