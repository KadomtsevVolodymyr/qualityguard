# data-integrity-checks: rule instructions

Generated from the rule registry. Do not edit by hand.

## DAT-INT-001 Server responses validated before persisting
medium | recommendation | fix risk low | autofix none | requires: localPersistence, httpClient
Intent: Prevent bad data corrupting local state.
Checks:
  - Check required fields and types are validated on decode before storing.
Mode: ai-assisted. Look in: Decoding and validation (identifiers: fromJson, jsonDecode, JSONDecoder, Codable, Gson, Moshi, kotlinx.serialization, zod, safeParse, yup, io-ts, Joi, JSON.parse, as Type casts) | Persistence writes (insert, save, put, setItem, UserDefaults.set, @Insert, SharedPreferences.edit, Hive put, sqflite insert, Core Data save, Realm write, IndexedDB put)
FAIL when:
  - Raw Map or any value written to storage without type or field checks
  - Unchecked cast from JSON to a model followed by a persistence write
  - Validation runs after the write
PASS/ACCEPT when:
  - Schema or typed decode with an error branch before any write
  - Invalid response leaves existing local data unchanged
  - Generated strict decoder (json_serializable, Codable, kotlinx.serialization with required fields)
  - Typed API client that throws on invalid payloads before the repository receives them
Exceptions:
  - Generated type-safe decoders with strict mode.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-001`

## DAT-INT-002 Null and missing field tolerance
medium | recommendation | fix risk low | autofix none | requires: httpClient
Intent: Avoid crashes on additive API changes.
Checks:
  - Check parsers tolerate unknown and optional fields.
Mode: ai-assisted. Look in: Model classes and decoders (fromJson, Codable init(from:), @JsonKey, @SerialName, Gson TypeAdapter, enum parsing with valueOf or fromValue, as! casts, ! force unwraps on decoded fields)
FAIL when:
  - Unknown enum value throws and breaks the whole list
  - Optional field force-cast or force-unwrapped
  - Decoder rejects unknown keys on a field-additive API
PASS/ACCEPT when:
  - Unknown enum maps to an Unknown case
  - Missing optional fields default to safe values
  - Strict decoding for a documented regulated payload
  - Server contract versioned so additive fields never occur
Exceptions:
  - Strict regulated payloads.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-002`

## DAT-INT-003 Timestamps stored in UTC
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Avoid timezone corruption.
Checks:
  - Check timestamps persist as UTC or with offset, converted for display only.
Mode: ai-assisted. Look in: Date handling (DateTime.now, DateTime.parse, toIso8601String, Date(), new Date(), Date.now, moment, dayjs, Instant, LocalDateTime, ZonedDateTime, NSDate, DateFormatter, ISO8601DateFormatter, SimpleDateFormat) | Storage writes that include dates (DB columns, JSON payloads, preference values)
FAIL when:
  - DateTime.now().toString() or local formatted string written without zone
  - LocalDateTime persisted for an event instant
  - Date formatted without timezone and parsed later in another zone
PASS/ACCEPT when:
  - Timestamps stored as UTC ISO 8601 or epoch
  - Conversion to local time happens in the presentation layer
  - Floating local time that is intentional (alarm or recurring local reminder), documented
  - Epoch millis or Instant values
Exceptions:
  - Floating local times such as alarms.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-003`

## DAT-INT-004 Money not stored as floating point
high | conditional | fix risk moderate | autofix none | requires: none | confirm: The app stores or calculates monetary amounts
Intent: Prevent rounding errors.
Checks:
  - Check monetary values use integer minor units or decimals.
Mode: ai-assisted. Look in: Fields named price, amount, total, balance, cost, fee, tax, subtotal, currency with float or number types (double, Double, float, CGFloat, REAL, FLOAT, number in TypeScript) | Arithmetic on those fields and persistence or API writes of them
FAIL when:
  - double or number used for a stored or sent amount
  - Sum of prices computed with floating point
  - Amount parsed from a string with parseDouble and written back
PASS/ACCEPT when:
  - Minor units or decimal type used end to end
  - Formatting done only for display
  - Integer minor units plus currency code
  - Decimal type or decimal string with fixed scale
  - Display-only estimates that are never stored or sent back as amounts
Exceptions:
  - Display-only estimates.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-004`

## DAT-INT-005 Unique identifiers are stable keys
medium | recommendation | fix risk low | autofix none | requires: none
Intent: Prevent merge errors.
Checks:
  - Check records are keyed by stable server IDs rather than list positions.
Mode: ai-assisted. Look in: Local record keys (primary key, id, uuid, index, position, indexOf, list index used in update or delete, autoIncrement, AUTOINCREMENT, @PrimaryKey(autoGenerate = true), Hive key) | Sync code that sends or matches local records to server records
FAIL when:
  - List index used as identity for update or delete
  - Local autoincrement sent to the server as the record identity
  - Identity regenerated on each sync
PASS/ACCEPT when:
  - Server id or stable uuid stored with each record
  - Updates targeted by stable id
  - Local-only drafts with no server identity (exception)
  - Local autoincrement used only as an internal key with a separate persisted server id
Exceptions:
  - Local-only drafts.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-005`

## DAT-INT-006 Conflict resolution defined for sync
medium | recommendation | fix risk low | autofix none | requires: localPersistence, httpClient | confirm: The app lets users edit data offline or from more than one device
Intent: Prevent silent overwrites.
Checks:
  - Check offline edits use versioning or last-write rules with conflict handling.
Mode: ai-assisted. Look in: Sync and upload code (identifiers: sync, pushChanges, outbox, pendingUpdates, dirty, etag, If-Match, version, updatedAt, lastModified, 409, 412, conflict, merge, resolve)
FAIL when:
  - Local edit uploaded with no version and overwrites newer server data silently
  - Conflict response ignored or treated as success
PASS/ACCEPT when:
  - Version or etag sent and stale writes rejected
  - Conflict surfaced or merged by a defined rule
  - Single-device app with no sync
  - Server-side merge with a documented rule (CRDT, field-level merge)
  - Last-write-wins that is documented as the product rule
Exceptions:
  - Single-device apps.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-006`

## DAT-INT-007 Draft input preserved across interruptions
low | recommendation | fix risk trivial | autofix none | requires: editableTextInput
Intent: Avoid losing user input.
Checks:
  - Check long forms persist drafts across backgrounding and process death.
Mode: ai-assisted. Look in: Long form screens (identifiers: TextEditingController, TextField, EditText, TextField(value:, UITextView, textarea, contentEditable, onChange, Form, useForm) | Lifecycle hooks that save drafts (didChangeAppLifecycleState, onPause, onStop, willResignActive, sceneDidEnterBackground, beforeunload, visibilitychange, saveDraft, draft)
FAIL when:
  - Long form cleared when the app is backgrounded or killed
  - Draft saved in memory only
  - Draft never cleared after a successful submit
PASS/ACCEPT when:
  - Draft persisted and restored on reopen
  - Draft cleared on submit
  - Short single-field inputs
  - Draft held in the framework's restoration state that survives process death
Exceptions:
  - Short single-field inputs.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-007`

## DAT-INT-008 Large payloads not kept in preferences
low | recommendation | fix risk trivial | autofix none | requires: localPersistence
Intent: Avoid slow startup and storage abuse.
Checks:
  - Check big blobs go to files or databases instead of key-value preferences.
Mode: ai-assisted. Look in: Key-value writes (SharedPreferences setString, UserDefaults set, AsyncStorage setItem, localStorage.setItem, Hive box put, MMKV encode, getSharedPreferences edit putString) | Values written: JSON.stringify or jsonEncode of lists, base64 image data, large strings
FAIL when:
  - Whole list of records serialized into one preference key
  - Image bytes or base64 blobs stored in preferences or localStorage
PASS/ACCEPT when:
  - Only small scalar settings in key-value storage
  - Records and binary data in a database or files
  - Small settings and flags
  - Preferences store that is designed for larger values (MMKV) and is documented as used this way
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-008`

## DAT-INT-009 Deserialization failures reported not swallowed
low | recommendation | fix risk trivial | autofix none | requires: httpClient
Intent: Avoid silently empty screens.
Checks:
  - Check decode errors are logged and surfaced with an error state.
Mode: ai-assisted. Look in: catch blocks and error mapping in repositories and data sources (catch, on Exception, catch (e), .catchError, rescue, Result.failure, Either.left, try?, runCatching) | UI error states (error, hasError, failure, isError, ErrorView, empty state)
FAIL when:
  - Empty catch block around a decode
  - Decode failure returns an empty list that renders as no data
  - Error swallowed with no log
PASS/ACCEPT when:
  - Decode failure logged and shown as an error with retry
  - Fallback default explicitly documented
  - Optional enrichment data where a default is acceptable (exception)
  - Error surfaced through a shared error mapper that the UI reads
Exceptions:
  - Optional enrichment data.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-009`

## DAT-INT-010 Encryption of sensitive local databases
medium | recommendation | fix risk low | autofix none | requires: localPersistence
Intent: Protect data on lost devices.
Checks:
  - Check databases with sensitive records use encryption or OS file protection.
Mode: ai-assisted. Look in: Database open calls (sqflite openDatabase, Drift NativeDatabase, Room.databaseBuilder, SQLCipher, Realm Configuration encryptionKey, Isar open, Core Data NSPersistentContainer, IndexedDB open) | File protection and key storage (SQLCipher passphrase, NSFileProtectionComplete, Keychain key, Keystore key, encryptionKey, flutter_secure_storage key)
FAIL when:
  - Sensitive records in an unencrypted database
  - Encryption key hardcoded or stored next to the database
PASS/ACCEPT when:
  - Sensitive database encrypted with a key from secure storage
  - Only non-sensitive data in unencrypted stores
  - Non-sensitive caches with no encryption
  - Default iOS data protection that is verified in the entitlements or file attributes
Exceptions:
  - Non-sensitive caches.
Full procedure and acceptance criteria: `qualityguard rules explain DAT-INT-010`

## DLC-SYN-001 Sync cursor advances only after a page is applied
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: A sync cursor saved before its page is written locally skips records permanently after an interruption.
Checks:
  - Find incremental sync code that stores a cursor, last-sync timestamp or page token
  - Check the stored value is written in the same transaction as the applied records, or after they commit
  - Check an interruption between fetch and apply re-fetches the same page on the next run
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: lastSync, syncToken, nextPageToken, cursor, updatedSince, since=, lastModified, checkpoint
FAIL when:
  - Last-sync timestamp is saved after fetching all pages and before writing them; a crash during writes loses the middle pages permanently
  - Page token is stored before the page is inserted, so a failed insert is never retried
PASS/ACCEPT when:
  - The cursor advances only with the records it covers, and a re-run after interruption re-applies safely
  - Cursor saved in the same transaction
  - Full resync on schema change
Exceptions:
  - Apps that always perform a full sync and store no cursor
Full procedure and acceptance criteria: `qualityguard rules explain DLC-SYN-001`

## DLC-SYN-002 Sync conflicts resolve by server version, not device clock
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: Multiple devices or clients can edit the same record and sync to a shared store
Intent: Last-write-wins decided by device clocks lets a device with a wrong clock overwrite newer edits.
Checks:
  - Find conflict resolution logic that compares timestamps or chooses a winner between local and remote records
  - Check the comparison uses a server-assigned version, revision or updatedAt set by the server, not the client clock
  - Check the losing edit is preserved or surfaced when the resolution discards it
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js,sql}" | Identifiers: updatedAt, modifiedAt, lastModified, Date.now(), DateTime.now(), System.currentTimeMillis(), version, revision, etag, conflict
FAIL when:
  - A tablet with a clock two hours behind overwrites every edit made on the phone because the local timestamp is always older
  - The local edit is replaced silently on conflict with no copy kept
PASS/ACCEPT when:
  - Conflicts are decided by server-assigned ordering and no edit is dropped without a trace
  - Server timestamp or version decides the winner
  - Conflict copy created for user choice
Exceptions:
  - Single-device apps and records that are never edited on more than one client
Full procedure and acceptance criteria: `qualityguard rules explain DLC-SYN-002`

## DLC-BKP-001 Restore from backup leaves the app and server data consistent
medium | conditional | fix risk moderate | autofix none | requires: none | confirm: App offers user backup or restore, or stores data in more than one system that must match
Intent: A restore that brings back one store without its counterpart leaves references pointing to records that do not exist.
Checks:
  - Find backup and restore code and the stores each one covers
  - Check restored records keep their foreign keys and references to other stores, or are re-linked on restore
  - Check restore is idempotent and does not duplicate records that already exist
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js,py,go,sql}" | Identifiers: backup, restore, import, export, dump, pg_restore, mysqldump, Backup, BackupAgent, importData, seed
FAIL when:
  - Restoring orders creates new customer ids, so the restored orders point to customers that were never restored
  - Running import twice doubles every line item
PASS/ACCEPT when:
  - Restore keeps references consistent and is safe to run again
  - Restore by stable business key with upsert
  - Platform device backup with app-level state excluded and documented
Exceptions:
  - Apps where backup is provided only by the platform at the device level with no app-level restore
Full procedure and acceptance criteria: `qualityguard rules explain DLC-BKP-001`
