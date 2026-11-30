# data-local-storage: rule instructions

Generated from the rule registry. Do not edit by hand.

## STO-LOC-001 Secrets stored in secure storage
critical | conditional | fix risk high | autofix none | requires: localPersistence
Intent: Keep tokens off plain-text storage.
Checks:
  - Check tokens and credentials use Keychain, Keystore or equivalent, not shared preferences or localStorage.
Mode: ai-assisted. Look in: Writes of tokens and credentials (identifiers: accessToken, refreshToken, password, apiKey, secret, session, setString, setItem, UserDefaults.set, localStorage.setItem, sessionStorage, Hive put, MMKV encode, writeAsString, shared_preferences, flutter_secure_storage, Keychain, EncryptedSharedPreferences, expo-secure-store, SecureStore) | Hardcoded secrets in client code (apiKey, client_secret, private key literals in bundles or Dart/Swift/Kotlin files)
FAIL when:
  - Access or refresh token written to shared_preferences, UserDefaults, AsyncStorage or localStorage
  - Plain file containing a credential in the app documents directory
  - Client bundle includes a private API secret
PASS/ACCEPT when:
  - Tokens written only through a secure store
  - Client contains only public keys and publishable identifiers
  - Public, non-sensitive identifiers in plain storage
  - Web sessions held in httpOnly cookies (covered by STO-LOC-010)
  - Secure store wrapper called by the repository
Runtime check: After signing in, search the app data directory for the token value (Android: adb shell run-as <package> with grep over shared_prefs and files; iOS: simulator app container). Expect no plaintext match outside the secure store.
Exceptions:
  - Public non-sensitive identifiers.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-001`

## STO-LOC-002 Storage schema versioned
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Allow safe upgrades.
Checks:
  - Check persisted formats or databases carry a version.
Mode: ai-assisted. Look in: Schema version markers (identifiers: schemaVersion, version:, onUpgrade, onCreate, PRAGMA user_version, Room version =, @Database(version, Realm schemaVersion, Core Data model version, IndexedDB onupgradeneeded, Hive typeId, storage version key)
FAIL when:
  - Persisted format changes with no version field or database version
  - Version constant never incremented after a schema change
PASS/ACCEPT when:
  - Database or store version declared and read at startup
  - Version bumped with each format change
  - Ephemeral cache that is rebuilt on each launch (exception)
  - Store whose format is versioned in the file name
Exceptions:
  - Ephemeral caches rebuilt on launch.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-002`

## STO-LOC-003 Database migrations tested
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Prevent data loss on app update.
Checks:
  - Check migrations exist for every schema version bump and have tests or fixtures.
Mode: runtime. Look in: Migration code (identifiers: Migration(, addMigrations, fallbackToDestructiveMigration, stepByStep, onUpgrade, schemaVersion, ALTER TABLE, migrationBlock, lightweight migration, mapping model, MigrationTestHelper, drift schema tests) | Test files for migrations (test/, androidTest/, *Migration*Test*)
FAIL when:
  - Version incremented with no migration for the step
  - Migration exists with no test or fixture
  - Skipped version step with no migration
PASS/ACCEPT when:
  - Migration present and tested for every step
  - Upgrade test from the previous release keeps data
  - First release with no earlier schema
  - Migration tests replaced by a documented manual upgrade test with recorded results
Runtime check: Install the previous released build, create representative data, install the new build over it without uninstalling, and confirm the data is present and readable.
Exceptions:
  - First release without prior versions.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-003`

## STO-LOC-004 Destructive migration fallback not silent
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Avoid silently wiping user data.
Checks:
  - Check fallbackToDestructiveMigration and equivalents are absent or limited to cache data.
Mode: ai-assisted. Look in: fallbackToDestructiveMigration, fallbackToDestructiveMigrationOnDowngrade, deleteRealmIfMigrationNeeded, DROP TABLE in onUpgrade, deleteDatabase, removeItem on upgrade, catch blocks that delete the database file and recreate it
FAIL when:
  - fallbackToDestructiveMigration on a database storing user records
  - Upgrade drops tables that hold user data without copy
  - Error handler deletes the database file silently
PASS/ACCEPT when:
  - Destructive path restricted to cache databases
  - User data copied before any destructive step
  - Destructive fallback on a cache-only database that is rebuilt from the server
  - Explicit user-consented reset with a warning
Exceptions:
  - Rebuildable cache databases.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-004`

## STO-LOC-005 Corrupt storage handled
medium | recommendation | fix risk low | autofix none | requires: localPersistence
Intent: Avoid crash loops on damaged files.
Checks:
  - Check decode and open errors are caught with recovery or reset path.
Mode: runtime. Look in: Database and file open code (openDatabase, Room build, Realm open, Hive openBox, JSON.parse of stored values, jsonDecode of stored values, Core Data loading, file reads at startup, SharedPreferences getString then decode)
FAIL when:
  - Exception from opening or decoding a stored value is not caught and the app fails on each launch
  - Recovery path deletes data without re-fetch or user notice
PASS/ACCEPT when:
  - Corrupt store detected, set aside or reset, and the app starts
  - Recovery logs the event
  - Recovery handled by the database library (SQLite auto-recovery) and verified
  - Store that is rebuilt from the server on each launch
Runtime check: Truncate or overwrite the local database or preferences file in the app container with garbage bytes, then relaunch. The app should reach the first screen and recover the data from the server or show a reset message.
Exceptions:
  - None.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-005`

## STO-LOC-006 Multi-step writes are transactional
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Prevent partial updates.
Checks:
  - Check related writes occur in a single transaction.
Mode: ai-assisted. Look in: Multi-write code (loops with insert, update, delete, saveAll, bulkWrite, batch, writeTxn, context.save after several changes, Firestore batch, IndexedDB transaction, multiple prefs writes in sequence) | Transaction wrappers (transaction {, db.transaction, withTransaction, @Transaction, writeTxn, beginTransaction, performBackgroundTask, WriteBatch, runTransaction, BEGIN, COMMIT)
FAIL when:
  - Parent row saved and child rows saved in separate awaits with no transaction
  - Loop of inserts that can stop midway and leave partial data
PASS/ACCEPT when:
  - Related writes wrapped in a transaction or batch
  - Failure path rolls back
  - Single-record writes
  - Operations where partial state is harmless and documented
  - Writes inside an existing framework transaction
Exceptions:
  - Single-record writes.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-006`

## STO-LOC-008 Sign-out clears user-scoped local data
high | conditional | fix risk moderate | autofix none | requires: localPersistence, userAuthentication
Intent: Prevent data leaking between accounts.
Checks:
  - Check logout clears caches, databases, files and secure storage for the user.
Mode: ai-assisted. Look in: Sign-out functions (identifiers: signOut, logout, logOut, clearSession, resetApp, deleteAccount, onSignOut, clear(), removeAll, deleteDatabase, box.clear, AsyncStorage.clear, localStorage.clear) | User-scoped storage (database file names with user id, per-user cache directories, prefs keys containing user id or email)
FAIL when:
  - Sign-out clears the token but leaves cached user records readable
  - Database or cache for the previous user is reused by the next account
PASS/ACCEPT when:
  - Sign-out removes user-scoped stores, caches and tokens
  - User-scoped stores keyed by account id
  - Per-device settings intentionally kept after sign-out
  - Data keyed by account id so that the next account opens an empty store
Exceptions:
  - Data intended to persist per device.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-008`

## STO-LOC-009 Storage quota and disk-full handled
low | recommendation | fix risk trivial | autofix none | requires: localPersistence
Intent: Avoid crashes when storage is full.
Checks:
  - Check write failures from low disk or quota are caught.
Mode: ai-assisted. Look in: Write calls to local storage (writeAsString, writeAsBytes, FileOutputStream, NSFileHandle write, insert, setItem, put, save, box.put) | Error handling around them (try, catch, on FileSystemException, SQLITE_FULL, QuotaExceededError, IOException, NSFileWriteOutOfSpaceError)
FAIL when:
  - Write without try or catch where a full disk would throw
  - localStorage.setItem without QuotaExceededError handling
  - Write failure retried in an unbounded loop
PASS/ACCEPT when:
  - Write failure caught and shown with a recovery option
  - Quota errors handled and the app continues
  - Read-only app with no local writes
  - Write failures propagated to a framework error boundary that shows an error screen
Exceptions:
  - Read-only apps.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-009`

## STO-LOC-010 Web storage not used for sensitive data
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: Reduce XSS impact.
Checks:
  - Check tokens and PII are not stored in localStorage or sessionStorage unless justified.
Mode: ai-assisted. Look in: localStorage.setItem, sessionStorage.setItem, window.localStorage, IndexedDB put, cookie writes without HttpOnly (document.cookie =), Cookies.set, useLocalStorage, persist middleware (zustand, redux-persist) | WebView content bridges that store values (webViewContent, postMessage handlers)
FAIL when:
  - Refresh token stored in localStorage
  - Personal data persisted in localStorage with no justification
  - Session token readable by any script through document.cookie without HttpOnly
PASS/ACCEPT when:
  - Sensitive values only in httpOnly cookies or memory
  - Only non-sensitive preferences in browser storage
  - Access token kept in memory only and refreshed through an httpOnly cookie
  - Non-sensitive UI preferences in localStorage
  - Documented SPA token strategy with CSP and short expiry (exception)
Exceptions:
  - Documented SPA token strategy with mitigations.
Full procedure and acceptance criteria: `qualityguard rules explain STO-LOC-010`

## UPD-MIG-001 On-device data migrations are idempotent and resumable
high | conditional | fix risk moderate | autofix none | requires: localPersistence
Intent: A local migration interrupted by a kill or crash during an app update must not duplicate or corrupt user data on the next launch.
Checks:
  - Find on-device migration code that runs at launch: database onUpgrade callbacks, Room migrations, Core Data mapping, Realm or Hive migrations, IndexedDB upgrade handlers, custom version steps
  - Check each step runs in a transaction and records its completion in the same transaction as the data change
  - Check re-running a completed step does not insert duplicate rows, reapply a transformation or resend events
  - Check the stored version is not advanced before the data change commits
Mode: ai-assisted. Look in: "**/*{migration,migrations,schema,database,db}*.{dart,kt,java,swift,ts,js,sql}" | Identifiers: onUpgrade, onOpen, Migration(, addMigrations, NSMigrationPolicy, schemaVersion, PRAGMA user_version, Realm schemaVersion, Hive typeId
FAIL when:
  - A step rewrites rows without a guard, so a relaunch after a kill applies a currency or unit conversion twice
  - The version number is saved before the rows are rewritten, so an interrupted migration is never retried and users see mixed data
PASS/ACCEPT when:
  - Each migration step is transactional and guarded, so an interrupted launch resumes and finishes without duplicates
  - Single transactional migration with version written last
  - Migration keyed by step id stored in the same database
Exceptions:
  - Apps with no on-device schema or with a single schema version that has never shipped a migration
Full procedure and acceptance criteria: `qualityguard rules explain UPD-MIG-001`

## UPD-PST-001 Persisted preferences keep their meaning across app updates
medium | conditional | fix risk low | autofix none | requires: localPersistence
Intent: Settings saved by an older build keep their values after an update that renames keys or changes value types.
Checks:
  - Find persisted key-value settings and their key names: SharedPreferences, UserDefaults, DataStore, localStorage, AsyncStorage, MMKV, Hive boxes
  - Compare keys and value types in the new build with those of the previously released build
  - Check renamed or retyped keys are read from the legacy key or converted, not only read under the new name
  - Check the default applies only when no legacy value exists
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx,js}" | Identifiers: SharedPreferences, getBool, getString, UserDefaults, DataStore, Preferences.Key, localStorage.getItem, AsyncStorage.getItem, MMKV
FAIL when:
  - A key renamed in the new build is read only under the new name, so saved notification and theme choices reset after the update
  - A boolean saved as a string is read with a typed getter that throws or falls back to the default for upgraded users
PASS/ACCEPT when:
  - Legacy keys and value types are read or migrated once, and defaults apply only when no legacy value exists
  - Versioned settings store with a migration step
  - Key kept with the same name and type across releases
Exceptions:
  - First public release of the app with no earlier persisted format
Full procedure and acceptance criteria: `qualityguard rules explain UPD-PST-001`

## UPD-ENM-001 Persisted enum and status values stay readable after renames
medium | conditional | fix risk low | autofix none | requires: localPersistence
Intent: Enum names or status strings written by an older build are parsed by the new build, and renamed or removed values must not crash or silently change meaning.
Checks:
  - Find enums serialized to disk, local database columns, cache payloads or preferences: name, rawValue, toString, ordinal, index
  - Check parsing of stored values handles unknown and legacy strings through a mapper with a defined fallback
  - Check persisted values are not stored by ordinal or index, which shifts meaning when a value is inserted
Mode: ai-assisted. Look in: "**/*.{dart,kt,java,swift,ts,tsx}" | Identifiers: .index, .ordinal, values.byName, valueOf(, RawRepresentable, Codable enum, @TypeConverter, enum.fromString, Enum.parse
FAIL when:
  - An enum stored by ordinal has a value inserted in the middle, so users see another status than the one saved
  - A removed status string is parsed with a throwing lookup, so the list screen fails for users with older cached data
PASS/ACCEPT when:
  - Stored values use stable codes, and old or unknown values resolve through a tolerant mapper
  - Explicit stable string codes with a tolerant mapper
  - Enum persisted by name and read with a default for unknown names
Exceptions:
  - Enums that are never persisted or sent to a server
Full procedure and acceptance criteria: `qualityguard rules explain UPD-ENM-001`
